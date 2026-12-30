import uuid

import app.models  # noqa: F401
import pytest
from sqlalchemy import text

from app.core.security import hash_token
from app.db.session import SessionLocal, engine
from app.models.integration import Integration
from app.models.project import Project
from app.models.sandbox import SandboxSession


@pytest.fixture(autouse=True)
def clean_db():
    # Refuse to run destructive cleanup against any other database.
    if engine.url.database != "apilytics_test":
        pytest.fail(
            f"Refusing to truncate database: {engine.url.database!r}. "
            "Tests require apilytics_test.",
            pytrace=False,
        )

    with engine.begin() as conn:
        actual_database = conn.execute(
            text("SELECT current_database()")
        ).scalar_one()

        if actual_database != "apilytics_test":
            pytest.fail(
                f"Connected to unexpected database: {actual_database!r}",
                pytrace=False,
            )

        conn.execute(text(
            """
            TRUNCATE TABLE
                telemetry_events,
                sandbox_sessions,
                integrations,
                projects
            RESTART IDENTITY CASCADE
            """
        ))

    yield


@pytest.fixture
def project_ctx():
    db = SessionLocal()
    try:
        project = Project(name="Test Project")
        db.add(project)
        db.flush()

        raw_token = "test-token-" + uuid.uuid4().hex
        integration = Integration(
            project_id=project.id,
            provider="test",
            name="Test Integration",
            credential_hash=hash_token(raw_token),
        )
        sandbox = SandboxSession(
            project_id=project.id,
            target_url="https://example.com",
        )

        db.add_all([integration, sandbox])
        db.commit()

        db.refresh(project)
        db.refresh(integration)
        db.refresh(sandbox)

        return {
            "project_id": str(project.id),
            "integration_id": str(integration.id),
            "token": raw_token,
            "sandbox_session_id": str(sandbox.id),
        }
    finally:
        db.close()
