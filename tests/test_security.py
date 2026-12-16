import asyncio
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.config import settings
from app.security import verify_api_key, verify_api_key_or_dashboard_session
from app.services.dashboard_auth_service import create_dashboard_session
from app.services.dashboard_session_service import SESSION_COOKIE_NAME


def make_request(cookies: dict[str, str] | None = None) -> Request:
    headers = []

    if cookies:
        cookie_header = "; ".join(f"{k}={v}" for k, v in cookies.items())
        headers.append((b"cookie", cookie_header.encode("utf-8")))

    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": headers,
    }
    return Request(scope)


def test_valid_api_key():
    api_key = settings.API_SECRET_KEY.get_secret_value()

    result = asyncio.run(verify_api_key(api_key))

    assert result == api_key


def test_invalid_api_key():
    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(verify_api_key("wrong-api-key"))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Invalid or missing API key"


def test_missing_api_key():
    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(verify_api_key(None))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Invalid or missing API key"


def test_dual_auth_valid_api_key():
    api_key = settings.API_SECRET_KEY.get_secret_value()
    request = make_request()

    result = asyncio.run(verify_api_key_or_dashboard_session(request, api_key))

    assert result == "api_key"


def test_dual_auth_valid_dashboard_cookie():
    token = create_dashboard_session()
    request = make_request({SESSION_COOKIE_NAME: token})

    result = asyncio.run(verify_api_key_or_dashboard_session(request, None))

    assert result == "dashboard_session"


def test_dual_auth_missing_credentials():
    request = make_request()

    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(verify_api_key_or_dashboard_session(request, None))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Authentication required"


def test_dual_auth_invalid_api_key_rejected_even_with_cookie():
    token = create_dashboard_session()
    request = make_request({SESSION_COOKIE_NAME: token})

    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(verify_api_key_or_dashboard_session(request, "wrong-api-key"))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Invalid API key"


def test_dual_auth_invalid_dashboard_cookie():
    request = make_request({SESSION_COOKIE_NAME: "tampered-session-token"})

    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(verify_api_key_or_dashboard_session(request, None))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Authentication required"


def test_dual_auth_expired_dashboard_cookie():
    token = create_dashboard_session()
    request = make_request({SESSION_COOKIE_NAME: token})

    with (
        patch("app.services.dashboard_auth_service.SESSION_MAX_AGE", -1),
        pytest.raises(HTTPException) as exc_info,
    ):
        asyncio.run(verify_api_key_or_dashboard_session(request, None))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Authentication required"
