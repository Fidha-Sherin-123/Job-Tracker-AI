from datetime import date, datetime, timezone

from extensions import db


class JobApplication(db.Model):
    __tablename__ = "job_applications"

    STATUSES = ("Applied", "Interview", "Selected", "Rejected")

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    company_name = db.Column(db.String(150), nullable=False)
    job_title = db.Column(db.String(150), nullable=False)
    location = db.Column(db.String(150))
    salary = db.Column(db.String(80))
    application_date = db.Column(db.Date, nullable=False, default=date.today)
    job_description = db.Column(db.Text)
    next_action = db.Column(db.String(200), nullable=False, default="")
    follow_up_date = db.Column(db.Date)
    status = db.Column(db.String(20), nullable=False, default="Applied")
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    user = db.relationship("User", back_populates="applications")
    interview_sessions = db.relationship(
        "InterviewSession",
        back_populates="application",
        cascade="all, delete-orphan",
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "company_name": self.company_name,
            "job_title": self.job_title,
            "location": self.location or "",
            "salary": self.salary or "",
            "application_date": (
                self.application_date.isoformat() if self.application_date else None
            ),
            "job_description": self.job_description or "",
            "next_action": self.next_action or "",
            "follow_up_date": (
                self.follow_up_date.isoformat() if self.follow_up_date else None
            ),
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
