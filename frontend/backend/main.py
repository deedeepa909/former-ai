"""Minimal isolated FastAPI AI Backend for AgriPulse AI (Gemini + RAG)."""

import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from ai.routes import router as ai_router

load_dotenv()

app = FastAPI(
    title="AgriPulse AI Backend",
    description="Isolated Gemini + RAG service for AgriPulse AI.",
    version="1.0.0",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(ai_router)
