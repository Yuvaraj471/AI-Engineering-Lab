import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.dependencies import get_ai_service
from app.main import app
from app.metrics import api_metrics
from app.models import AIRequestLog
from app.schemas import AIResponse


@pytest.fixture
def ai_test_environment():

    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        bind=test_engine,
        autoflush=False,
        autocommit=False,
    )

    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    api_metrics.reset()

    with TestClient(
        app,
        headers={
            "X-API-Key": settings.API_SECRET_KEY.get_secret_value(),
        },
    ) as client:
        try:
            yield client, db
        finally:
            app.dependency_overrides.clear()
            db.close()
            Base.metadata.drop_all(bind=test_engine)
            test_engine.dispose()
            api_metrics.reset()


def test_ai_success_persists_request(ai_test_environment):

    client, db = ai_test_environment

    async def mock_ai_service(message, difficulty):
        return AIResponse(
            topic="Python",
            explanation="Python is a programming language.",
            difficulty=difficulty,
            key_points=["Easy to learn", "Widely used"],
        )

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        "/ai",
        json={
            "message": "Explain Python",
            "difficulty": "Beginner",
        },
    )

    assert response.status_code == 200

    record = db.query(AIRequestLog).one()

    assert record.message == "Explain Python"
    assert record.status == "success"
    assert record.status_code == 200
    assert record.response_time is not None
    assert record.response_time >= 0
    assert record.ai_service_failure is False

    metrics = api_metrics.get_metrics()

    assert metrics["total_requests"] == 1
    assert metrics["successful_requests"] == 1
    assert metrics["failed_requests"] == 0


def test_ai_gemini_failure_persists_request(ai_test_environment):

    client, db = ai_test_environment

    async def mock_ai_service(message, difficulty):
        raise RuntimeError("Mock Gemini service failure")

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        "/ai",
        json={
            "message": "Explain Python",
            "difficulty": "Beginner",
        },
    )

    assert response.status_code == 502
    assert response.json()["detail"] == ("AI service is temporarily unavailable")

    record = db.query(AIRequestLog).one()

    assert record.message == "Explain Python"
    assert record.status == "failed"
    assert record.status_code == 502
    assert record.response_time is not None
    assert record.response_time >= 0
    assert record.ai_service_failure is True

    metrics = api_metrics.get_metrics()

    assert metrics["total_requests"] == 1
    assert metrics["successful_requests"] == 0
    assert metrics["failed_requests"] == 1
    assert metrics["ai_service_failures"] == 1


def test_ai_unexpected_failure_persists_request(ai_test_environment):

    client, db = ai_test_environment

    async def mock_ai_service(message, difficulty):
        raise ValueError("Mock unexpected failure")

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        "/ai",
        json={
            "message": "Explain Python",
            "difficulty": "Beginner",
        },
    )

    assert response.status_code == 500
    assert response.json()["detail"] == ("An unexpected server error occurred")

    record = db.query(AIRequestLog).one()

    assert record.message == "Explain Python"
    assert record.status == "failed"
    assert record.status_code == 500
    assert record.response_time is not None
    assert record.response_time >= 0
    assert record.ai_service_failure is False

    metrics = api_metrics.get_metrics()

    assert metrics["total_requests"] == 1
    assert metrics["successful_requests"] == 0
    assert metrics["failed_requests"] == 1
