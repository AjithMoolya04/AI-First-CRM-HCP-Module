# AI-First CRM HCP Module

An intelligent, AI-driven Customer Relationship Management (CRM) module tailored for Healthcare Professionals (HCPs). 

This project revolutionizes how medical sales representatives and liaisons log their interactions. Instead of manually filling out tedious, multi-field forms, users simply describe their meeting in a conversational chat interface. An advanced AI agent processes the conversation, extracts all relevant data (such as hospital name, products discussed, HCP sentiment, and follow-ups), and automatically fills out and saves the CRM form in real-time.

## 🚀 Features

- **Conversational Data Entry**: Chat with the AI assistant to log meetings naturally.
- **Live Form Syncing**: Watch the CRM form update in real-time as the AI agent parses your conversation.
- **Agentic Workflow**: Powered by LangGraph, the AI has access to specific tools that allow it to safely log, edit, and save interactions.
- **Ultra-Fast Inference**: Uses Groq's Llama-3.3-70b-versatile model to ensure the chat and form updates feel instantaneous.
- **Sentiment & Follow-up Analysis**: Automatically infers HCP sentiment and generates actionable follow-up tasks.

## 🛠️ Tech Stack

### Frontend
- **React.js**: Bootstrapped with Create React App.
- **Tailwind CSS**: For modern, responsive, and beautiful UI styling.
- **Redux Toolkit**: For state management.
- **Axios**: For API communication.

### Backend
- **FastAPI**: High-performance Python web framework.
- **SQLAlchemy & SQLite**: Async database operations (using `aiosqlite`).
- **LangChain & LangGraph**: Orchestrates the AI agent's state machine and tool calling.
- **Groq API**: Lightning-fast LLM inference using Llama 3 models.

## ⚙️ Setup & Installation

### Prerequisites
- Node.js (v16+)
- Python (3.9+)
- A [Groq API Key](https://console.groq.com/)

### 1. Backend Setup

Navigate to the `backend` directory:
```bash
cd backend
```

Create a virtual environment and install dependencies:
```bash
python -m venv venv
source venv/bin/activate  # On Windows use: venv\Scripts\activate
pip install -r requirements.txt
```

Set up your environment variables. Create a `.env` file in the `backend` folder:
```env
GROQ_API_KEY=your_groq_api_key_here
```

Start the FastAPI backend:
```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

Navigate to the `frontend` directory:
```bash
cd frontend
```

Install dependencies:
```bash
npm install
```

Set up your environment variables. Create a `.env` file in the `frontend` folder:
```env
REACT_APP_API_URL=http://127.0.0.1:8000/api
```

Start the React development server:
```bash
npm start
```

## 🧠 How the AI Works

The AI is built on **LangGraph**, which creates a state machine for the agent. When you send a message, the LLM analyzes it and decides if it needs to use any of its provided tools (e.g., `log_interaction`, `edit_interaction`, `save_interaction`). 
1. **Extraction**: The LLM extracts entities (doctor name, products, etc.) and calls the `log_interaction` tool.
2. **Correction**: If you correct the AI ("Actually, the sentiment was negative"), it calls the `edit_interaction` tool to patch the specific fields.
3. **Commit**: Once the details are finalized, the LLM calls the `save_interaction` tool, signaling the backend to persist the data to the SQLite database.
