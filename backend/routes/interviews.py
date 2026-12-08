"""Interview preparation endpoints (per logged-in user)."""

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import current_user, jwt_required

from extensions import db
from models import InterviewSession, JobApplication
from services.interview_prep import generate_questions

interviews_bp = Blueprint("interviews", __name__, url_prefix="/api/interviews")


def _ai_config():
    return {
        "api_key": current_app.config.get("AI_API_KEY", ""),
        "base_url": current_app.config.get("AI_BASE_URL", ""),
        "model": current_app.config.get("AI_MODEL", ""),
        "timeout": current_app.config.get("AI_TIMEOUT", 45),
    }


def _owned_session(session_id):
    return InterviewSession.query.filter_by(
        id=session_id, user_id=current_user.id
    ).first()


@interviews_bp.get("")
@jwt_required()
def list_sessions():
    query = InterviewSession.query.filter_by(user_id=current_user.id)

    raw_application_id = request.args.get("application_id")
    if raw_application_id not in (None, ""):
        try:
            application_id = int(raw_application_id)
        except (TypeError, ValueError):
            return jsonify({"error": "application_id must be a number."}), 400
        query = query.filter_by(application_id=application_id)

    sessions = query.order_by(
        InterviewSession.updated_at.desc(), InterviewSession.id.desc()
    ).all()

    return jsonify({"sessions": [session.to_dict() for session in sessions]})


@interviews_bp.get("/<int:session_id>")
@jwt_required()
def get_session(session_id):
    session = _owned_session(session_id)
    if session is None:
        return jsonify({"error": "Preparation session not found."}), 404
    return jsonify({"session": session.to_dict()})


@interviews_bp.post("")
@jwt_required()
def create_session():
    data = request.get_json(silent=True) or {}

    try:
        application_id = int(data.get("application_id"))
    except (TypeError, ValueError):
        return jsonify({"error": "Choose an application first."}), 400

    application = JobApplication.query.filter_by(
        id=application_id, user_id=current_user.id
    ).first()
    if application is None:
        return jsonify({"error": "Application not found."}), 404

    result, provider, notice = generate_questions(
        application.company_name,
        application.job_title,
        application.job_description or "",
        _ai_config(),
    )

    if not result.get("questions"):
        return (
            jsonify(
                {
                    "error": "We could not generate questions for this "
                    "application. Add a job description and try again."
                }
            ),
            400,
        )

    session = InterviewSession.query.filter_by(
        user_id=current_user.id, application_id=application.id
    ).first()

    if session is None:
        session = InterviewSession(
            user_id=current_user.id,
            application_id=application.id,
        )
        db.session.add(session)

    session.company_name = application.company_name
    session.job_title = application.job_title
    session.provider = provider
    session.result = result
    session.practiced = []

    db.session.commit()

    payload = {"session": session.to_dict()}
    if notice:
        payload["notice"] = notice
    return jsonify(payload), 201


@interviews_bp.patch("/<int:session_id>")
@jwt_required()
def update_progress(session_id):
    session = _owned_session(session_id)
    if session is None:
        return jsonify({"error": "Preparation session not found."}), 404

    data = request.get_json(silent=True) or {}
    practiced = data.get("practiced")
    if not isinstance(practiced, list):
        return jsonify({"error": "practiced must be a list of question numbers."}), 400

    question_count = len((session.result or {}).get("questions", []))
    cleaned = set()
    for value in practiced:
        if isinstance(value, bool) or not isinstance(value, int):
            return jsonify({"error": "practiced must contain whole numbers."}), 400
        if value < 0 or value >= question_count:
            return jsonify({"error": "A question number is out of range."}), 400
        cleaned.add(value)

    session.practiced = sorted(cleaned)
    db.session.commit()

    return jsonify({"session": session.to_dict()})
