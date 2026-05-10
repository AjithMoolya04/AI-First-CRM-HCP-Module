from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from ..database import get_db
from ..models.interaction import Interaction
from ..schemas.interaction import (
    InteractionCreate,
    InteractionOut,
)
from ..langgraph_agent import LangGraphAgent
from fastapi.responses import JSONResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter()
agent = LangGraphAgent()


@router.post("/log", response_model=InteractionOut)
async def log_interaction(payload: dict, db: AsyncSession = Depends(get_db)):
    print(f">>> HIT /log with payload: {payload.keys()}")
    chat = payload.get("chat") or payload.get("text")
    current_data = payload.get("current_data", {})
    if not chat:
        raise HTTPException(status_code=400, detail="Missing 'chat' or 'text' field")

    result = await agent.run(chat, current_data)
    structured = result["data"]
    print(f"--- AI Log Interaction Result ---\n{structured}")

    # Map structured to InteractionCreate
    ic = InteractionCreate(
        doctor_name=structured.get("doctor_name"),
        hospital=structured.get("hospital"),
        notes=structured.get("notes"),
        products=structured.get("products"),
        follow_ups=structured.get("follow_ups"),
    )
    # Ensure Pydantic models or complex objects are serialized to plain JSON
    products_json = jsonable_encoder(ic.products) if ic.products is not None else None
    followups_json = jsonable_encoder(ic.follow_ups) if ic.follow_ups is not None else None

    obj = Interaction(
        doctor_name=ic.doctor_name,
        hospital=ic.hospital,
        notes=ic.notes,
        products=products_json,
        follow_ups=followups_json,
        sentiment=structured.get("sentiment"),
    )
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return obj


@router.post("/parse")
async def parse_interaction(payload: dict):
    print(f">>> HIT /parse with payload: {payload.keys()}")
    """Parse interaction text with the AI agent and return structured fields without persisting.
    Accepts current_data for context (essential for edits).
    """
    text = payload.get("text") or payload.get("chat")
    current_data = payload.get("current_data", {})
    if not text:
        raise HTTPException(status_code=400, detail="Missing 'text' or 'chat' field")

    try:
        result = await agent.run(text, current_data)
        print(f"--- AI Parse Result ---\n{result}")
        # Ensure response is JSON serializable
        return JSONResponse(content=jsonable_encoder(result))
    except Exception as e:
        logger.exception("Unexpected error during parse")
        return JSONResponse(status_code=502, content={"error": "AI provider error", "detail": str(e)})


@router.get("/interactions", response_model=List[InteractionOut])
async def list_interactions(db: AsyncSession = Depends(get_db)):
    """Return all interactions, newest first."""
    q = await db.execute(select(Interaction).order_by(Interaction.created_at.desc()))
    return q.scalars().all()


@router.get("/interactions/{interaction_id}", response_model=InteractionOut)
async def get_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    q = await db.execute(select(Interaction).where(Interaction.id == interaction_id))
    interaction = q.scalar_one_or_none()
    if not interaction:
        raise HTTPException(status_code=404, detail="Not found")
    return interaction
