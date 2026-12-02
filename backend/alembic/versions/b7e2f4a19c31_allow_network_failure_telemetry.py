"""Allow browser network-failure telemetry and index source_type.

Revision ID: b7e2f4a19c31
Revises: 148878f489e6
"""
from alembic import op
import sqlalchemy as sa

revision = "b7e2f4a19c31"
down_revision = "148878f489e6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column(
        "telemetry_events",
        "latency_ms",
        existing_type=sa.Float(),
        nullable=True,
    )
    op.alter_column(
        "telemetry_events",
        "failure_kind",
        existing_type=sa.String(length=64),
        type_=sa.String(length=128),
        existing_nullable=True,
    )
    op.create_index(
        "ix_telemetry_events_source_type",
        "telemetry_events",
        ["source_type"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_telemetry_events_source_type", table_name="telemetry_events")
    op.alter_column(
        "telemetry_events",
        "failure_kind",
        existing_type=sa.String(length=128),
        type_=sa.String(length=64),
        existing_nullable=True,
    )
    # Keep latency nullable: browser failure rows may already contain NULL latency.
