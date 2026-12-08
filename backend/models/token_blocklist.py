from datetime import datetime, timezone

from extensions import db


class TokenBlocklist(db.Model):
    """Revoked JWT IDs so a logged-out token cannot be used again."""

    __tablename__ = "token_blocklist"

    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(36), nullable=False, unique=True, index=True)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
