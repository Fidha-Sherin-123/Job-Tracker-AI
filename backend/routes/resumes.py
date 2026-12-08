"""Resume upload and AI/ATS analysis endpoints."""

import re
import uuid
from pathlib import Path

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import current_user, jwt_required
from werkzeug.utils import secure_filename

from extensions import db
from models import ResumeAnalysis
from services.resume_analyzer import (
    ResumeParseError,
    analyze_resume,
    extract_pdf_text,
)

resumes_bp = Blueprint("resumes", __name__, url_prefix="/api/resumes")


@resumes_bp.post("/analyze")
@jwt_required()
def analyze():
    file = request.files.get("resume")
    if file is None or not (file.filename or "").strip():
        return jsonify({"error": "Please choose a PDF resume to analyze."}), 400

    filename = secure_filename(file.filename)
    if not filename or not filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported."}), 400

    header = file.stream.read(5)
    file.stream.seek(0)
    if header != b"%PDF-":
        return jsonify({"error": "This file is not a valid PDF."}), 400

    try:
        text = extract_pdf_text(file.stream)
    except ResumeParseError as error:
        return jsonify({"error": str(error)}), 400

    if len(re.sub(r"\s+", " ", text)) < 100:
        return (
            jsonify(
                {
                    "error": "This PDF contains too little text. If it is a "
                    "scanned image, export a text-based PDF and try again."
                }
            ),
            400,
        )

    target_role = (request.form.get("target_role") or "").strip()[:120]

    ai_config = {
        "api_key": current_app.config.get("AI_API_KEY", ""),
        "base_url": current_app.config.get("AI_BASE_URL", ""),
        "model": current_app.config.get("AI_MODEL", ""),
        "timeout": current_app.config.get("AI_TIMEOUT", 45),
    }
    result, provider, notice = analyze_resume(text, target_role, ai_config)

    user_folder = Path(current_app.config["UPLOAD_FOLDER"]) / str(current_user.id)
    user_folder.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}_{filename}"
    file.stream.seek(0)
    file.save(user_folder / stored_name)

    record = ResumeAnalysis(
        user_id=current_user.id,
        filename=filename,
        stored_path=f"{current_user.id}/{stored_name}",
        target_role=target_role,
        provider=provider,
        score=result["ats_score"],
        result=result,
    )
    db.session.add(record)
    db.session.commit()

    payload = {"analysis": record.to_dict()}
    if notice:
        payload["notice"] = notice
    return jsonify(payload), 201


@resumes_bp.get("/latest")
@jwt_required()
def latest():
    record = (
        ResumeAnalysis.query.filter_by(user_id=current_user.id)
        .order_by(ResumeAnalysis.created_at.desc(), ResumeAnalysis.id.desc())
        .first()
    )
    return jsonify({"analysis": record.to_dict() if record else None})
