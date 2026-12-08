"""Job application CRUD + dashboard statistics (per logged-in user)."""

import calendar
import csv
import io
from datetime import date

from flask import Blueprint, Response, jsonify, request
from flask_jwt_extended import current_user, jwt_required
from sqlalchemy import or_

from extensions import db
from models import JobApplication
from request_utils import json_object

applications_bp = Blueprint(
    "applications", __name__, url_prefix="/api/applications"
)


def _clean_text(value, field, label, errors, max_length, required=False):
    """Trim a text value and collect a friendly validation error."""
    text = value if isinstance(value, str) else ("" if value is None else str(value))
    text = text.strip()

    if required and not text:
        errors[field] = f"{label} is required."
    elif len(text) > max_length:
        errors[field] = f"{label} must be {max_length} characters or fewer."

    return text


def _validate_payload(data):
    errors = {}

    company_name = _clean_text(
        data.get("company_name"), "company_name", "Company name", errors, 150, True
    )
    job_title = _clean_text(
        data.get("job_title"), "job_title", "Job title", errors, 150, True
    )
    location = _clean_text(
        data.get("location"), "location", "Location", errors, 150
    )
    salary = _clean_text(data.get("salary"), "salary", "Salary", errors, 80)
    job_description = _clean_text(
        data.get("job_description"),
        "job_description",
        "Job description",
        errors,
        10000,
    )
    next_action = _clean_text(
        data.get("next_action"), "next_action", "Next action", errors, 200
    )

    raw_status = data.get("status")
    if raw_status in (None, ""):
        status = "Applied"
    else:
        status = raw_status.strip() if isinstance(raw_status, str) else ""
    if status not in JobApplication.STATUSES:
        errors["status"] = "Choose a valid application status."

    raw_date = data.get("application_date")
    if raw_date in (None, ""):
        application_date = date.today()
    else:
        try:
            application_date = date.fromisoformat(str(raw_date))
        except ValueError:
            application_date = None
            errors["application_date"] = "Use a valid date (YYYY-MM-DD)."

    raw_follow_up = data.get("follow_up_date")
    if raw_follow_up in (None, ""):
        follow_up_date = None
    else:
        try:
            follow_up_date = date.fromisoformat(str(raw_follow_up))
        except ValueError:
            follow_up_date = None
            errors["follow_up_date"] = "Use a valid follow-up date (YYYY-MM-DD)."

    values = {
        "company_name": company_name,
        "job_title": job_title,
        "location": location,
        "salary": salary,
        "job_description": job_description,
        "next_action": next_action,
        "follow_up_date": follow_up_date,
        "status": status,
        "application_date": application_date,
    }
    return values, errors


def _owned_application(application_id):
    return JobApplication.query.filter_by(
        id=application_id, user_id=current_user.id
    ).first()


def _filtered_application_query():
    """Build the list query with the optional search/status filters."""
    query = JobApplication.query.filter_by(user_id=current_user.id)

    search = (request.args.get("search") or "").strip()
    status = (request.args.get("status") or "").strip()

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                JobApplication.company_name.ilike(pattern),
                JobApplication.job_title.ilike(pattern),
            )
        )

    if status:
        if status not in JobApplication.STATUSES:
            return None
        query = query.filter_by(status=status)

    return query


@applications_bp.get("")
@jwt_required()
def list_applications():
    query = _filtered_application_query()
    if query is None:
        return jsonify({"error": "Unknown application status."}), 400

    applications = query.order_by(
        JobApplication.application_date.desc(), JobApplication.id.desc()
    ).all()

    return jsonify({"applications": [app.to_dict() for app in applications]})


@applications_bp.get("/export")
@jwt_required()
def export_applications():
    query = _filtered_application_query()
    if query is None:
        return jsonify({"error": "Unknown application status."}), 400

    applications = query.order_by(
        JobApplication.application_date.desc(), JobApplication.id.desc()
    ).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Company",
            "Job title",
            "Location",
            "Salary",
            "Applied on",
            "Status",
            "Next action",
            "Follow-up date",
            "Job description",
            "Created at",
        ]
    )
    for app in applications:
        writer.writerow(
            [
                app.company_name,
                app.job_title,
                app.location or "",
                app.salary or "",
                app.application_date.isoformat() if app.application_date else "",
                app.status,
                app.next_action or "",
                app.follow_up_date.isoformat() if app.follow_up_date else "",
                (app.job_description or "").replace("\r\n", "\n"),
                app.created_at.isoformat() if app.created_at else "",
            ]
        )

    # The BOM helps Excel open UTF-8 files with symbols such as £ and €.
    content = "\ufeff" + buffer.getvalue()
    filename = f"job-applications-{date.today().isoformat()}.csv"
    return Response(
        content,
        mimetype="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@applications_bp.get("/stats")
@jwt_required()
def stats():
    applications = JobApplication.query.filter_by(user_id=current_user.id).all()

    by_status = {status: 0 for status in JobApplication.STATUSES}
    for application in applications:
        by_status[application.status] = by_status.get(application.status, 0) + 1

    # Last six months, oldest first, including months with zero applications.
    today = date.today()
    year, month = today.year, today.month
    month_keys = []
    for _ in range(6):
        month_keys.append((year, month))
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    month_keys.reverse()

    month_counts = {key: 0 for key in month_keys}
    for application in applications:
        key = (application.application_date.year, application.application_date.month)
        if key in month_counts:
            month_counts[key] += 1

    monthly = [
        {
            "key": f"{y}-{m:02d}",
            "label": calendar.month_abbr[m],
            "count": month_counts[(y, m)],
        }
        for y, m in month_keys
    ]

    recent = sorted(
        applications,
        key=lambda app: (app.application_date, app.id),
        reverse=True,
    )[:5]

    # Follow-ups that are overdue or due in the next two weeks. Finished
    # applications (selected/rejected) are not reminders any more.
    follow_ups = []
    for application in applications:
        if application.follow_up_date is None:
            continue
        if application.status not in ("Applied", "Interview"):
            continue
        days_until = (application.follow_up_date - today).days
        if days_until <= 14:
            item = application.to_dict()
            item["days_until"] = days_until
            follow_ups.append(item)

    follow_ups.sort(key=lambda item: (item["follow_up_date"], item["id"]))

    return jsonify(
        {
            "total": len(applications),
            "by_status": by_status,
            "monthly": monthly,
            "recent": [app.to_dict() for app in recent],
            "follow_ups": follow_ups[:5],
        }
    )


@applications_bp.post("")
@jwt_required()
def create_application():
    data = json_object()
    values, errors = _validate_payload(data)

    if errors:
        return jsonify({"errors": errors}), 400

    application = JobApplication(user_id=current_user.id, **values)
    db.session.add(application)
    db.session.commit()

    return jsonify({"application": application.to_dict()}), 201


@applications_bp.put("/<int:application_id>")
@jwt_required()
def update_application(application_id):
    application = _owned_application(application_id)
    if application is None:
        return jsonify({"error": "Application not found."}), 404

    data = json_object()
    values, errors = _validate_payload(data)

    if errors:
        return jsonify({"errors": errors}), 400

    for field, value in values.items():
        setattr(application, field, value)

    db.session.commit()
    return jsonify({"application": application.to_dict()})


@applications_bp.delete("/<int:application_id>")
@jwt_required()
def delete_application(application_id):
    application = _owned_application(application_id)
    if application is None:
        return jsonify({"error": "Application not found."}), 404

    db.session.delete(application)
    db.session.commit()
    return jsonify({"message": "Application deleted."})
