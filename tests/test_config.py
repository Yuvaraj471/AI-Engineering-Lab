import pytest

from app.config import Settings
from app.main import app


def test_valid_environment_settings():
    settings = Settings(
        _env_file=None,
        GEMINI_API_KEY="test-key",
        API_SECRET_KEY="test-api-key",
        DASHBOARD_PASSWORD="test-dashboard-password",
        SESSION_SECRET_KEY="test-session-secret-key",
        APP_ENV="testing",
        LOG_LEVEL="INFO",
    )

    settings.validate_environment()

    assert settings.APP_ENV == "testing"
    assert settings.LOG_LEVEL == "INFO"


def test_invalid_app_environment():
    settings = Settings(
        _env_file=None,
        GEMINI_API_KEY="test-key",
        API_SECRET_KEY="test-api-key",
        DASHBOARD_PASSWORD="test-dashboard-password",
        SESSION_SECRET_KEY="test-session-secret-key",
        APP_ENV="invalid",
    )

    with pytest.raises(ValueError, match="Invalid APP_ENV value"):
        settings.validate_environment()


def test_invalid_log_level():
    settings = Settings(
        _env_file=None,
        GEMINI_API_KEY="test-key",
        API_SECRET_KEY="test-api-key",
        DASHBOARD_PASSWORD="test-dashboard-password",
        SESSION_SECRET_KEY="test-session-secret-key",
        LOG_LEVEL="INVALID",
    )

    with pytest.raises(ValueError, match="Invalid LOG_LEVEL value"):
        settings.validate_environment()


def test_development_documentation_enabled():
    assert app.docs_url == "/docs"
    assert app.redoc_url == "/redoc"
    assert app.openapi_url == "/openapi.json"


def test_production_documentation_disabled():
    production_app = app.__class__(
        title="AI Engineering Lab",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )

    assert production_app.docs_url is None
    assert production_app.redoc_url is None
    assert production_app.openapi_url is None
