from datetime import datetime, timezone

from extensions import db


class InterviewSession(db.Model):
    __tablename__ = "interview_sessions"
    __table_args__ = (
        db.UniqueConstraint(
            "user_id", "application_id", name="uq_interview_session_per_application"
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_name = db.Column(db.String(150), nullable=False, default="")
    job_title = db.Column(db.String(150), nullable=False, default="")
    provider = db.Column(db.String(30), nullable=False, default="local")
    result = db.Column(db.JSON, nullable=False)
    practiced = db.Column(db.JSON, nullable=False, default=list)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    user = db.relationship("User", back_populates="interview_sessions")
    application = db.relationship("JobApplication", back_populates="interview_sessions")

    def to_dict(self) -> dict:
        questions = (self.result or {}).get("questions", [])
        practiced = [index for index in (self.practiced or []) if 0 <= index < len(questions)]
        return {
            "id": self.id,
            "application_id": self.application_id,
            "company_name": self.company_name,
            "job_title": self.job_title,
            "provider": self.provider,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "question_count": len(questions),
            "practiced_count": len(practiced),
            "practiced": practiced,
            "result": self.result,
        }
