import logging
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load environment from backend/.env for local development
load_dotenv()

# Configure simple logging so module-level INFO logs are visible during startup
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

from .database import init_db
from .routes.interactions import router as interactions_router

app = FastAPI(title="AI-First CRM HCP Module - Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(interactions_router, prefix="/api")


@app.on_event("startup")
async def on_startup():
    await init_db()


@app.get("/")
async def read_root():
    return {"message": "Backend app running"}
