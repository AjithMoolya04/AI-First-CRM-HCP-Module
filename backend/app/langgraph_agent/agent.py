import os
import json
import ast
import re
from typing import Annotated, Any, Dict, List, Optional, TypedDict

from langchain_groq import ChatGroq
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from sqlalchemy import select, or_
from ..database import SessionLocal
from ..models.interaction import Interaction

# Define the state of our agent
class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], lambda x, y: x + y]
    interaction_data: Dict[str, Any]

# Define Tools with detailed arguments for the LLM to fill
@tool
def log_interaction(
    doctor_name: str,
    hospital: Optional[str] = None,
    notes: Optional[str] = None,
    sentiment: Optional[str] = "neutral",
    products: Optional[Any] = None,
    follow_ups: Optional[Any] = None
) -> Dict[str, Any]:
    """Logs a new interaction. 
    'products' should be a list like [{'name': 'product_name'}].
    'follow_ups' should be a list like [{'action': 'do something'}].
    """
    # Robust parsing if LLM sends strings or single items
    def normalize_list(val, key):
        if not val: return []
        if isinstance(val, str):
            try:
                # Try to parse if it's a stringified list
                import ast
                parsed = ast.literal_eval(val)
                if isinstance(parsed, list): return parsed
            except:
                return [{key: val}]
        if isinstance(val, list):
            return [v if isinstance(v, dict) else {key: str(v)} for v in val]
        return [{key: str(val)}]

    return {
        "doctor_name": doctor_name,
        "hospital": hospital,
        "notes": notes,
        "sentiment": sentiment,
        "products": normalize_list(products, "name"),
        "follow_ups": normalize_list(follow_ups, "action")
    }

@tool
def edit_interaction(
    edits: Dict[str, Any]
) -> Dict[str, Any]:
    """Updates specific fields in the current interaction. Use this when the user wants to correct or change something."""
    return edits

@tool
def save_interaction() -> str:
    """Finalize and save the current interaction to the database. Use this when the user says 'save' or 'confirm'."""
    return "SAVED_TO_DB"

@tool
async def search_interactions(query: str) -> Dict[str, Any]:
    """Search for previous interactions by doctor name or hospital."""
    async with SessionLocal() as session:
        stmt = select(Interaction).where(
            or_(
                Interaction.doctor_name.ilike(f"%{query}%"),
                Interaction.hospital.ilike(f"%{query}%")
            )
        ).order_by(Interaction.created_at.desc()).limit(5)
        result = await session.execute(stmt)
        interactions = result.scalars().all()
        
        data = []
        for ix in interactions:
            data.append({
                "id": ix.id,
                "doctor_name": ix.doctor_name,
                "hospital": ix.hospital,
                "date": ix.created_at.strftime("%Y-%m-%d") if ix.created_at else "",
                "notes": ix.notes,
                "sentiment": ix.sentiment
            })
            
        return {
            "ui_action": "show_search_results",
            "results": data,
            "message": f"Found {len(data)} interactions for {query}."
        }

@tool
async def get_pending_followups() -> Dict[str, Any]:
    """Fetch doctors that need follow-up and recommend priority."""
    async with SessionLocal() as session:
        stmt = select(Interaction).where(Interaction.follow_ups != None).order_by(Interaction.created_at.desc()).limit(10)
        result = await session.execute(stmt)
        interactions = result.scalars().all()
        
        followups = []
        for ix in interactions:
            if ix.follow_ups:
                f_list = ix.follow_ups if isinstance(ix.follow_ups, list) else [ix.follow_ups]
                for f in f_list:
                    if f and isinstance(f, dict):
                        followups.append({
                            "doctor_name": ix.doctor_name,
                            "hospital": ix.hospital,
                            "action": f.get("action", str(f)),
                            "date": ix.created_at.strftime("%Y-%m-%d") if ix.created_at else ""
                        })
        
        return {
            "ui_action": "show_followup_cards",
            "results": followups,
            "message": f"Found {len(followups)} pending follow-ups."
        }

@tool
async def summarize_meetings(date_str: str) -> Dict[str, Any]:
    """Summarize today's meetings. The user will ask to summarize meetings."""
    async with SessionLocal() as session:
        stmt = select(Interaction).order_by(Interaction.created_at.desc()).limit(10)
        result = await session.execute(stmt)
        interactions = result.scalars().all()
        
        notes_text = ""
        for ix in interactions:
            if ix.notes:
                notes_text += f"- Dr. {ix.doctor_name} ({ix.hospital}): {ix.notes}\\n"
            
        if not notes_text:
            return {"ui_action": "show_summary", "summary": "No meetings found to summarize.", "message": "No meetings to summarize."}
            
        from .groq import GroqClient
        client = GroqClient()
        client.model = "gemma2-9b-it"
        prompt = f"Summarize these meetings concisely in a short paragraph:\\n{notes_text}"
        try:
            summary_res = await client.infer(prompt)
            summary_text = summary_res.get("text", str(summary_res))
        except Exception as e:
            summary_text = f"Summary generation failed: {e}"
            
        return {
            "ui_action": "show_summary",
            "summary": summary_text,
            "message": "Here is the summary of the meetings."
        }

tools = [log_interaction, edit_interaction, save_interaction, search_interactions, get_pending_followups, summarize_meetings]
tool_node = ToolNode(tools)

class LangGraphAgent:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        self.model_name = os.getenv("GROQ_MODEL_NAME", "llama-3.3-70b-versatile")
        
        self.llm = ChatGroq(
            groq_api_key=self.api_key,
            model_name=self.model_name,
            temperature=0
        ).bind_tools(tools)
        
        # Build the graph
        workflow = StateGraph(AgentState)
        
        workflow.add_node("agent", self._call_model)
        workflow.add_node("action", tool_node)
        
        workflow.set_entry_point("agent")
        
        workflow.add_conditional_edges(
            "agent",
            self._should_continue,
            {
                "continue": "action",
                "end": END
            }
        )
        
        workflow.add_edge("action", "agent")
        
        self.app = workflow.compile()

    def _should_continue(self, state: AgentState):
        messages = state["messages"]
        last_message = messages[-1]
        print(f"--- Checking continue: {last_message.tool_calls if hasattr(last_message, 'tool_calls') else 'No tool calls'} ---")
        if last_message.tool_calls:
            return "continue"
        return "end"

    async def _call_model(self, state: AgentState):
        print(f"--- Calling Model with {len(state['messages'])} messages ---")
        messages = state["messages"]
        # Inject system prompt
        system_content = (
            "You are a CRM AI. Control the form. "
            "Use 'log_interaction' for logs, 'edit_interaction' for edits. "
            "Use 'save_interaction' ONLY when the user explicitly says to save or confirms details. "
            "Use 'search_interactions' to show past interactions with a doctor. "
            "Use 'get_pending_followups' to show doctors needing follow-up. "
            "Use 'summarize_meetings' to summarize today's meetings. "
            "Products/Follow-ups must be lists of objects: [{'name': '...'}]. "
            "Form: " + json.dumps(state.get("interaction_data", {})) + "\\n"
            "IMPORTANT: Once you have updated the form or called a query tool, you MUST output a short, conversational message back to the user and STOP calling tools. "
            "CRITICAL: NEVER repeat, show, or output the raw JSON data or form state in your conversational response. Only output human-readable text."
        )
        
        # We handle system message carefully to not keep appending it
        if not messages or not isinstance(messages[0], SystemMessage):
            messages = [SystemMessage(content=system_content)] + messages
        else:
            messages[0] = SystemMessage(content=system_content)
            
        response = await self.llm.ainvoke(messages)
        print(f"--- Model Response content: {response.content[:50]}... Tool Calls: {len(response.tool_calls) if response.tool_calls else 0} ---")
        return {"messages": [response]}

    async def run(self, user_input: str, current_data: Dict[str, Any] = None) -> Dict[str, Any]:
        """Entry point for the frontend API."""
        print(f"--- Running Agent for input: {user_input} ---")
        state = {
            "messages": [HumanMessage(content=user_input)],
            "interaction_data": current_data or {}
        }
        
        print("--- Invoking Graph ---")
        result = await self.app.ainvoke(state)
        print("--- Graph Invocation Complete ---")
        
        # Aggregate data from tool calls
        final_data = (current_data or {}).copy()
        save_triggered = False
        ui_actions = []
        
        for msg in result["messages"]:
            if isinstance(msg, ToolMessage):
                try:
                    # Robust parsing for tool output
                    try:
                        tool_out = json.loads(msg.content)
                    except:
                        tool_out = ast.literal_eval(msg.content)
                        
                    if msg.name == "log_interaction":
                        final_data.update(tool_out)
                    elif msg.name == "edit_interaction":
                        final_data.update(tool_out)
                    elif msg.name == "save_interaction":
                        save_triggered = True
                    elif msg.name in ["search_interactions", "get_pending_followups", "summarize_meetings"]:
                        if isinstance(tool_out, dict) and "ui_action" in tool_out:
                            ui_actions.append(tool_out)
                except:
                    pass
        
        # Get the final response text from the assistant
        assistant_msg = ""
        for msg in reversed(result["messages"]):
            if isinstance(msg, AIMessage) and msg.content:
                content = msg.content
                # Strip raw JSON blocks if the model accidentally included them
                content = re.sub(r'```json.*?```', '', content, flags=re.DOTALL)
                content = re.sub(r'\{.*"doctor_name".*\}', '', content, flags=re.DOTALL)
                content = content.strip()
                if content:
                    assistant_msg = content
                    break
        
        if not assistant_msg and any(isinstance(m, AIMessage) and m.tool_calls for m in result["messages"]):
            assistant_msg = "I've processed your request."

        return {
            "data": final_data,
            "message": assistant_msg,
            "save_triggered": save_triggered,
            "ui_actions": ui_actions
        }
