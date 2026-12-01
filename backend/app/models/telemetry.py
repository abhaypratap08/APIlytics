import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class TelemetryEvent(Base):
    __tablename__ = "telemetry_events"
    
    __table_args__ = (
        CheckConstraint(
            "(integration_id IS NOT NULL AND sandbox_session_id IS NULL) OR "
            "(integration_id IS NULL AND sandbox_session_id IS NOT NULL)",
            name="ck_telemetry_source_attribution",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True, nullable=False, index=True)
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    
    # Source attribution (Mode B = nginx, Mode A = browser_sandbox)
    integration_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("integrations.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    sandbox_session_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sandbox_sessions.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    source_type: Mapped[str] = mapped_column(
    String(32),
    nullable=False,
    index=True,
    server_default="nginx",
    )

    # Event details
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    origin_host: Mapped[str | None] = mapped_column(String(255), nullable=True)
    method: Mapped[str] = mapped_column(String(10), nullable=False)
    route_template: Mapped[str] = mapped_column(String(512), nullable=False, index=True)
    resource_type: Mapped[str | None] = mapped_column(String(32), nullable=True)

    # Status and failures
    status_code: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    failure_kind: Mapped[str | None] = mapped_column(String(128), nullable=True)

    latency_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    
    # Sizes
    request_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    response_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    client_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    service_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    sandbox_session = relationship("SandboxSession", back_populates="events")
