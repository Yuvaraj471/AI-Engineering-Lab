import pytest

from app.dependencies import get_ai_service
from app.main import app
from app.metrics import api_metrics
from app.models import AIRequestLog
from app.schemas import AIResponse
from app.services.dashboard_auth_service import create_dashboard_session


def authenticate_dashboard(client):
    session_token = create_dashboard_session()

    client.cookies.set(
        "dashboard_session",
        session_token,
    )


@pytest.mark.parametrize(
    "endpoint",
    [
        "/playground/generate",
        "/api/v1/playground/generate",
    ],
)
def test_playground_success_persists_request(
    playground_test_environment,
    endpoint,
):
    client, db = playground_test_environment

    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty):
        return AIResponse(
            topic="Python",
            explanation="Python is a programming language.",
            difficulty=difficulty,
            key_points=["Easy to learn", "Widely used"],
        )

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        endpoint,
        json={
            "message": "Explain Python",
            "difficulty": "Beginner",
        },
    )

    assert response.status_code == 200
    assert response.json()["topic"] == "Python"
    assert response.json()["difficulty"] == "Beginner"

    record = db.query(AIRequestLog).one()

    assert record.message == "Explain Python"
    assert record.topic == "Python"
    assert record.status == "success"
    assert record.status_code == 200
    assert record.response_time is not None
    assert record.response_time >= 0
    assert record.ai_service_failure is False

    metrics = api_metrics.get_metrics()

    assert metrics["total_requests"] == 1
    assert metrics["successful_requests"] == 1
    assert metrics["failed_requests"] == 0


def test_playground_requires_dashboard_session(
    playground_test_environment,
):
    client, db = playground_test_environment

    response = client.post(
        "/playground/generate",
        json={
            "message": "Explain Python",
            "difficulty": "Beginner",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Dashboard authentication required"

    assert db.query(AIRequestLog).count() == 0


def test_playground_gemini_failure_persists_request(
    playground_test_environment,
):
    client, db = playground_test_environment

    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty):
        raise RuntimeError("Mock Gemini service failure")

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        "/playground/generate",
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
    assert metrics["failed_requests"] == 1
    assert metrics["ai_service_failures"] == 1


def test_playground_unexpected_failure_persists_request(
    playground_test_environment,
):
    client, db = playground_test_environment

    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty):
        raise ValueError("Mock unexpected failure")

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        "/playground/generate",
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
    assert metrics["failed_requests"] == 1
