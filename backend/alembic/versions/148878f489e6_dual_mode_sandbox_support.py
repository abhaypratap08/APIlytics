"""dual_mode_sandbox_support

Adds sandbox_sessions and extends telemetry_events with sandbox-specific
fields (sandbox_session_id, origin_host, resource_type).
Allows nullable integration_id, status_code, and latency_ms for
browser network failures.

Revision ID: 148878f489e6
Revises: 6ad13ce0e791
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "148878f489e6"
down_revision = "6ad13ce0e791"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Create SandboxSession table
    op.create_table(
        "sandbox_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("status", sa.String(32), nullable=False, server_default="active"),
        sa.Column("target_url", sa.String(2048), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    # 2. Add sandbox-specific telemetry columns.
    op.add_column(
        "telemetry_events",
        sa.Column(
            "sandbox_session_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("sandbox_sessions.id", ondelete="CASCADE"),
            nullable=True,
        ),
    )
    op.create_index(
        "ix_telemetry_events_sandbox_session_id",
        "telemetry_events",
        ["sandbox_session_id"],
    )
    op.add_column("telemetry_events", sa.Column("origin_host", sa.String(255), nullable=True))
    op.add_column("telemetry_events", sa.Column("resource_type", sa.String(32), nullable=True))

    # 3. Allow NULLs for browser network failures
    op.alter_column(
        "telemetry_events",
        "integration_id",
        existing_type=postgresql.UUID(as_uuid=True),
        nullable=True,
    )
    op.alter_column(
        "telemetry_events",
        "status_code",
        existing_type=sa.Integer(),
        nullable=True,
    )
    op.alter_column(
        "telemetry_events",
        "latency_ms",
        existing_type=sa.Float(),
        nullable=True,
    )

    # 4. Add source attribution constraint
    op.create_check_constraint(
        "ck_telemetry_source_attribution",
        "telemetry_events",
        "(integration_id IS NOT NULL AND sandbox_session_id IS NULL) OR "
        "(integration_id IS NULL AND sandbox_session_id IS NOT NULL)",
    )



def downgrade() -> None:
    # Remove sandbox telemetry before restoring the old schema.
    # These records cannot be represented by the old schema.
    op.execute(
        "DELETE FROM telemetry_events "
        "WHERE sandbox_session_id IS NOT NULL"
    )
    op.drop_constraint("ck_telemetry_source_attribution", "telemetry_events", type_="check")
    op.alter_column("telemetry_events", "integration_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False)


    op.drop_column("telemetry_events", "sandbox_session_id")
    op.drop_column("telemetry_events", "origin_host")
    op.drop_column("telemetry_events", "resource_type")
    op.alter_column(
        "telemetry_events",
        "latency_ms",
        existing_type=sa.Float(),
        nullable=False,
    )

    op.drop_table("sandbox_sessions")
