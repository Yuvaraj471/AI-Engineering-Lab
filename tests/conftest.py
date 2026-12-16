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


@pytest.fixture(autouse=True)
def reset_metrics():
    api_metrics.reset()


@pytest.fixture
def client():
    with TestClient(
        app,
        raise_server_exceptions=False,
        headers={"X-API-Key": settings.API_SECRET_KEY.get_secret_value()},
    ) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def override_ai_service():
    def override_dependency(service):
        app.dependency_overrides[get_ai_service] = lambda: service

    yield override_dependency

    app.dependency_overrides.clear()


@pytest.fixture
def playground_test_environment():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    testing_session_local = sessionmaker(
        bind=test_engine,
        autoflush=False,
        autocommit=False,
    )

    Base.metadata.create_all(bind=test_engine)

    db = testing_session_local()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    api_metrics.reset()

    with TestClient(
        app,
        raise_server_exceptions=False,
    ) as test_client:
        try:
            yield test_client, db
        finally:
            app.dependency_overrides.clear()
            db.close()
            Base.metadata.drop_all(bind=test_engine)
            test_engine.dispose()
            api_metrics.reset()
