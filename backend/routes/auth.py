"""Authentication endpoints: register, login, current user, logout."""

import re

from flask import Blueprint, jsonify
from flask_jwt_extended import (
    create_access_token,
    current_user,
    get_jwt,
    jwt_required,
)

from extensions import db
from models import TokenBlocklist, User
from request_utils import json_object

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _token_for(user: User) -> str:
    # Flask-JWT-Extended 4.7 requires the JWT identity to be a string.
    return create_access_token(identity=str(user.id))


@auth_bp.post("/register")
def register():
    data = json_object()

    full_name = data.get("full_name")
    full_name = full_name.strip() if isinstance(full_name, str) else ""
    email = data.get("email")
    email = email.strip().lower() if isinstance(email, str) else ""
    password = data.get("password")
    password = password if isinstance(password, str) else ""

    errors = {}
    if len(full_name) < 2:
        errors["full_name"] = "Please enter your full name."
    if not EMAIL_PATTERN.match(email):
        errors["email"] = "Please enter a valid email address."
    if len(password) < 8:
        errors["password"] = "Password must be at least 8 characters."

    if errors:
        return jsonify({"errors": errors}), 400

    if User.query.filter_by(email=email).first():
        return (
            jsonify({"errors": {"email": "An account with this email already exists."}}),
            409,
        )

    user = User(full_name=full_name, email=email)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return (
        jsonify({"access_token": _token_for(user), "user": user.to_dict()}),
        201,
    )


@auth_bp.post("/login")
def login():
    data = json_object()
    email = data.get("email")
    email = email.strip().lower() if isinstance(email, str) else ""
    password = data.get("password")
    password = password if isinstance(password, str) else ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if user is None or not user.check_password(password):
        # Same message for unknown email and wrong password (safer).
        return jsonify({"error": "Invalid email or password."}), 401

    return jsonify({"access_token": _token_for(user), "user": user.to_dict()})


@auth_bp.get("/me")
@jwt_required()
def me():
    return jsonify({"user": current_user.to_dict()})


@auth_bp.post("/logout")
@jwt_required()
def logout():
    token_id = get_jwt()["jti"]
    db.session.add(TokenBlocklist(jti=token_id))
    db.session.commit()
    return jsonify({"message": "Logged out successfully."})
