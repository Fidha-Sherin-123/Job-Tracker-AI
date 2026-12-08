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

    # The React dev server is allowed to call this API.
    CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]
