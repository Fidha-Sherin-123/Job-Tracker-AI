"""JobTrack AI - Flask backend entry point."""

import os
import sqlite3
from pathlib import Path

from flask import Flask, jsonify
from sqlalchemy import event, inspect, text
from sqlalchemy.engine import Engine

from config import Config
from extensions import cors, db, jwt
from models import TokenBlocklist, User
from routes.applications import applications_bp
from routes.auth import auth_bp
from routes.interviews import interviews_bp
from routes.resumes import resumes_bp


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
    """SQLite ignores foreign keys unless this pragma is turned on."""
    if isinstance(dbapi_connection, sqlite3.Connection):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def _migrate_sqlite_schema():
    """Add columns introduced in later stages to an existing SQLite table.

    ``db.create_all()`` creates missing tables but never alters existing ones,
    so this keeps older local databases working after an update.
    """
    inspector = inspect(db.engine)
    if "job_applications" not in inspector.get_table_names():
        return

    columns = {
        column["name"] for column in inspector.get_columns("job_applications")
    }
    statements = []
    if "next_action" not in columns:
        statements.append(
            "ALTER TABLE job_applications "
            "ADD COLUMN next_action VARCHAR(200) NOT NULL DEFAULT ''"
        )
    if "follow_up_date" not in columns:
        statements.append(
            "ALTER TABLE job_applications ADD COLUMN follow_up_date DATE"
        )

    for statement in statements:
        db.session.execute(text(statement))
    if statements:
        db.session.commit()


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    # Make sure the folders we need exist.
    Path(app.config["INSTANCE_DIR"]).mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, origins=app.config["CORS_ORIGINS"])

    app.register_blueprint(auth_bp)
    app.register_blueprint(applications_bp)
    app.register_blueprint(resumes_bp)
    app.register_blueprint(interviews_bp)

    @jwt.user_lookup_loader
    def load_user(_jwt_header, jwt_data):
        return db.session.get(User, int(jwt_data["sub"]))

    @jwt.token_in_blocklist_loader
    def is_token_revoked(_jwt_header, jwt_payload):
        return (
            db.session.query(TokenBlocklist.id)
            .filter_by(jti=jwt_payload["jti"])
            .first()
            is not None
        )

    @app.get("/api/health")
    def health():
        """Report whether the API and the SQLite database are reachable."""
        database_ok = False
        try:
            db.session.execute(text("SELECT 1"))
            database_ok = True
        except Exception:  # pragma: no cover - only hit when the DB is broken
            database_ok = False

        return jsonify(
            status="ok" if database_ok else "degraded",
            app="JobTrack AI",
            database="connected" if database_ok else "unavailable",
        )

    @app.errorhandler(413)
    def file_too_large(_error):
        return jsonify({"error": "The file is too large. Maximum size is 5 MB."}), 413

    # Create tables that do not exist yet (fine for local SQLite development).
    with app.app_context():
        db.create_all()
        _migrate_sqlite_schema()

    return app


app = create_app()

if __name__ == "__main__":
    # Debug mode is convenient locally; set FLASK_DEBUG=0 to disable it.
    debug = os.getenv("FLASK_DEBUG", "1").strip().lower() not in {
        "0",
        "false",
        "no",
        "off",
    }
    app.run(host="127.0.0.1", port=5000, debug=debug)
