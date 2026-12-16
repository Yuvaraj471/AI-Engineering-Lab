from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import AIRequestLog


def create_test_database():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    Base.metadata.create_all(bind=engine)

    return engine, TestingSessionLocal


def create_request(
    db,
    status="success",
    response_time=None,
    status_code=200,
    ai_service_failure=False,
):
    record = AIRequestLog(
        message="Test AI request",
        difficulty="Beginner",
        topic="Python",
        explanation="Test explanation",
        key_points=["Testing"],
        status=status,
        response_time=response_time,
        status_code=status_code,
        ai_service_failure=ai_service_failure,
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record


def test_metrics_empty_database():
    engine, TestingSessionLocal = create_test_database()
    db = TestingSessionLocal()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            response = client.get("/metrics")

        assert response.status_code == 200

        data = response.json()

        assert data["status"] == "success"

        metrics = data["metrics"]

        assert metrics["total_requests"] == 0
        assert metrics["successful_requests"] == 0
        assert metrics["failed_requests"] == 0
        assert metrics["average_response_time"] == 0.0
        assert metrics["max_response_time"] == 0.0
        assert metrics["error_rate_percentage"] == 0.0
        assert metrics["ai_service_failures"] == 0
        assert metrics["status_codes"] == {}

    finally:
        app.dependency_overrides.clear()
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def test_metrics_persisted_request_aggregates():
    engine, TestingSessionLocal = create_test_database()
    db = TestingSessionLocal()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    try:
        create_request(
            db,
            status="success",
            response_time=0.5,
            status_code=200,
        )

        create_request(
            db,
            status="success",
            response_time=1.5,
            status_code=200,
        )

        create_request(
            db,
            status="failed",
            response_time=2.0,
            status_code=502,
            ai_service_failure=True,
        )

        # Historical request with an unknown response time.
        create_request(
            db,
            status="success",
            response_time=None,
            status_code=200,
        )

        with TestClient(app) as client:
            response = client.get("/metrics")

        assert response.status_code == 200

        data = response.json()
        metrics = data["metrics"]

        assert metrics["total_requests"] == 4
        assert metrics["successful_requests"] == 3
        assert metrics["failed_requests"] == 1

        assert metrics["average_response_time"] == 1.3333
        assert metrics["max_response_time"] == 2.0

        assert metrics["error_rate_percentage"] == 25.0
        assert metrics["ai_service_failures"] == 1

        assert metrics["status_codes"] == {
            "200": 3,
            "502": 1,
        }

    finally:
        app.dependency_overrides.clear()
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
