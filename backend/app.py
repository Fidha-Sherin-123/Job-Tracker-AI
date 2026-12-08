"""JobTrack AI - Flask backend entry point.

Stage 1 only contains a health-check endpoint. The health check opens the
SQLite database to prove that the Flask server and SQLite are working.
"""

import sqlite3
from pathlib import Path

from flask import Flask, jsonify
from flask_cors import CORS

from config import Config


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    # Make sure the folders we need exist.
    Path(app.config["INSTANCE_DIR"]).mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)

    CORS(app, origins=app.config["CORS_ORIGINS"])

    @app.get("/api/health")
    def health():
        """Report whether the API and the SQLite database are reachable."""
        database_ok = False
        try:
            db_path = app.config["SQLALCHEMY_DATABASE_URI"].replace("sqlite:///", "")
            connection = sqlite3.connect(db_path)
            connection.execute("SELECT 1")
            connection.close()
            database_ok = True
        except sqlite3.Error:
            database_ok = False

        return jsonify(
            status="ok" if database_ok else "degraded",
            app="JobTrack AI",
            database="connected" if database_ok else "unavailable",
        )

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
