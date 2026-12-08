from datetime import datetime, timezone

from extensions import db


class ResumeAnalysis(db.Model):
    __tablename__ = "resume_analyses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    filename = db.Column(db.String(255), nullable=False)
    stored_path = db.Column(db.String(300), nullable=False)
    target_role = db.Column(db.String(150), nullable=False, default="")
    provider = db.Column(db.String(30), nullable=False, default="local")
    score = db.Column(db.Integer, nullable=False, default=0)
    result = db.Column(db.JSON, nullable=False)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    user = db.relationship("User", back_populates="analyses")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "filename": self.filename,
            "target_role": self.target_role,
            "provider": self.provider,
            "score": self.score,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "result": self.result,
        }
