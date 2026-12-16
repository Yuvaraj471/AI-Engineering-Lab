import secrets

from fastapi import HTTPException, Request, Security, status
from fastapi.security import APIKeyHeader

from app.config import settings
from app.services.dashboard_auth_service import verify_dashboard_session
from app.services.dashboard_session_service import SESSION_COOKIE_NAME

api_key_header = APIKeyHeader(
    name="X-API-Key",
    auto_error=False,
)


async def verify_api_key(
    api_key: str | None = Security(api_key_header),
):
    expected_api_key = settings.API_SECRET_KEY.get_secret_value()

    if not api_key or not secrets.compare_digest(
        api_key,
        expected_api_key,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )

    return api_key


async def verify_api_key_or_dashboard_session(
    request: Request,
    api_key: str | None = Security(api_key_header),
) -> str:
    """Authenticate via X-API-Key header or signed dashboard_session cookie."""
    expected_api_key = settings.API_SECRET_KEY.get_secret_value()

    if api_key is not None:
        if secrets.compare_digest(api_key, expected_api_key):
            return "api_key"

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
        )

    session_token = request.cookies.get(SESSION_COOKIE_NAME)

    if session_token and verify_dashboard_session(session_token):
        return "dashboard_session"

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required",
    )
