from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models import AIRequestLog
from app.services.dashboard_auth_service import create_dashboard_session
from app.services.dashboard_session_service import SESSION_COOKIE_NAME


@pytest.fixture
def history_session():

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

    try:
        yield db

    finally:
        app.dependency_overrides.clear()
        db.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


@pytest.fixture
def history_client(history_session):

    with TestClient(
        app,
        headers={"X-API-Key": settings.API_SECRET_KEY.get_secret_value()},
    ) as test_client:

        yield test_client


def test_history_empty_database(history_client):

    response = history_client.get("/history")

    assert response.status_code == 200

    data = response.json()

    assert data["total_records"] == 0
    assert data["skip"] == 0
    assert data["limit"] == 10
    assert data["has_next"] is False
    assert data["has_previous"] is False
    assert data["records"] == []


def test_history_returns_records(history_client, history_session):

    history_session.add_all(
        [
            AIRequestLog(
                message="Explain Python",
                difficulty="Beginner",
                topic="Python",
                explanation="Python is easy to learn.",
                key_points=["Simple", "Popular"],
            ),
            AIRequestLog(
                message="Explain FastAPI",
                difficulty="Intermediate",
                topic="FastAPI",
                explanation="FastAPI is a Python web framework.",
                key_points=["Fast", "Modern"],
            ),
        ]
    )

    history_session.commit()

    response = history_client.get("/history")

    assert response.status_code == 200

    data = response.json()

    assert data["total_records"] == 2
    assert len(data["records"]) == 2
    assert data["records"][0]["message"] == "Explain FastAPI"
    assert data["records"][1]["message"] == "Explain Python"


def test_history_pagination(history_client, history_session):

    history_session.add_all(
        [
            AIRequestLog(
                message=f"Test request {i}",
                difficulty="Beginner",
                topic="Python",
                explanation="Test explanation",
                key_points=["Testing"],
            )
            for i in range(12)
        ]
    )

    history_session.commit()

    response = history_client.get(
        "/history",
        params={"skip": 0, "limit": 5},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total_records"] == 12
    assert data["skip"] == 0
    assert data["limit"] == 5
    assert len(data["records"]) == 5
    assert data["has_next"] is True
    assert data["has_previous"] is False


def test_history_filtering(history_client, history_session):

    history_session.add_all(
        [
            AIRequestLog(
                message="Explain Python",
                difficulty="Beginner",
                topic="Python",
                explanation="Python explanation",
                key_points=["Easy"],
            ),
            AIRequestLog(
                message="Explain FastAPI",
                difficulty="Intermediate",
                topic="FastAPI",
                explanation="FastAPI explanation",
                key_points=["Fast"],
            ),
            AIRequestLog(
                message="Explain Python advanced",
                difficulty="Advanced",
                topic="Python",
                explanation="Advanced Python explanation",
                key_points=["Powerful"],
            ),
        ]
    )

    history_session.commit()

    response = history_client.get(
        "/history",
        params={
            "difficulty": "Beginner",
            "topic": "Python",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total_records"] == 1
    assert len(data["records"]) == 1
    assert data["records"][0]["topic"] == "Python"
    assert data["records"][0]["difficulty"] == "Beginner"


def test_history_pagination_navigation(history_client, history_session):

    history_session.add_all(
        [
            AIRequestLog(
                message=f"Navigation request {i}",
                difficulty="Beginner",
                topic="Python",
                explanation="Navigation test",
                key_points=["Testing"],
            )
            for i in range(7)
        ]
    )

    history_session.commit()

    # Check page 2
    page_two = history_client.get(
        "/history",
        params={"skip": 5, "limit": 5},
    )

    assert page_two.status_code == 200

    page_two_data = page_two.json()

    assert page_two_data["has_previous"] is True
    assert page_two_data["has_next"] is False
    assert len(page_two_data["records"]) == 2

    # Check final page
    final_page = history_client.get(
        "/history",
        params={"skip": 10, "limit": 5},
    )

    assert final_page.status_code == 200

    final_page_data = final_page.json()

    assert final_page_data["has_previous"] is True
    assert final_page_data["has_next"] is False
    assert final_page_data["records"] == []


def test_history_invalid_pagination(history_client):

    invalid_requests = [
        {"skip": -1, "limit": 5},
        {"skip": 0, "limit": 0},
        {"skip": 0, "limit": 101},
    ]

    for params in invalid_requests:

        response = history_client.get(
            "/history",
            params=params,
        )

        assert response.status_code == 422


def test_history_with_valid_dashboard_session(history_session):
    with TestClient(app, raise_server_exceptions=False) as test_client:
        test_client.cookies.set(SESSION_COOKIE_NAME, create_dashboard_session())
        response = test_client.get("/history")

    assert response.status_code == 200
    assert response.json()["total_records"] == 0


def test_history_rejects_missing_invalid_and_expired_credentials(history_session):
    token = create_dashboard_session()

    with TestClient(app, raise_server_exceptions=False) as test_client:
        missing_response = test_client.get("/history")

        invalid_key_response = test_client.get(
            "/history",
            headers={"X-API-Key": "wrong-key"},
        )

        test_client.cookies.set(SESSION_COOKIE_NAME, "bad-cookie")
        invalid_cookie_response = test_client.get("/history")

        with patch("app.services.dashboard_auth_service.SESSION_MAX_AGE", -1):
            test_client.cookies.set(SESSION_COOKIE_NAME, token)
            expired_cookie_response = test_client.get("/history")

    assert missing_response.status_code == 401
    assert invalid_key_response.status_code == 401
    assert invalid_cookie_response.status_code == 401
    assert expired_cookie_response.status_code == 401
