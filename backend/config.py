"""Application configuration.

Values are read from environment variables (see .env.example) so that
secrets never live inside the source code.
"""

import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Load variables from backend/.env if the file exists.
load_dotenv(BASE_DIR / ".env")


class Config:
    # Used by Flask to sign session data.
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me")

    # Used by Flask-JWT-Extended to sign login tokens.
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-change-me")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    # Error responses use {"error": "..."} instead of the default {"msg": "..."}.
    JWT_ERROR_MESSAGE_KEY = "error"

    # SQLite database file: backend/instance/jobtrack.db
    INSTANCE_DIR = BASE_DIR / "instance"
    SQLALCHEMY_DATABASE_URI = "sqlite:///" + str(INSTANCE_DIR / "jobtrack.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Folder for uploaded PDF resumes.
    UPLOAD_FOLDER = BASE_DIR / "uploads"
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5 MB upload limit

    # OpenAI-compatible AI provider (Groq, OpenRouter, Ollama, OpenAI...).
    # Leave AI_API_KEY empty to use the built-in local ATS analyzer.
    AI_API_KEY = (os.getenv("AI_API_KEY") or "").strip()
    AI_BASE_URL = (
        os.getenv("AI_BASE_URL") or "https://api.groq.com/openai/v1"
    ).rstrip("/")
    AI_MODEL = os.getenv("AI_MODEL") or "llama-3.3-70b-versatile"
    AI_TIMEOUT = int(os.getenv("AI_TIMEOUT") or "45")

    # The React dev server is allowed to call this API by default. Add your
    # deployed frontend origin(s) through the CORS_ORIGINS env variable,
    # separated by commas, e.g. "https://jobtrack.netlify.app".
    CORS_ORIGINS = [
        origin.strip()
        for origin in (
            os.getenv("CORS_ORIGINS")
            or "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]
