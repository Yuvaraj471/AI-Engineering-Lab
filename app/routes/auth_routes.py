from typing import Annotated

from fastapi import APIRouter, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from app.rate_limiter import limiter
from app.services.dashboard_auth_service import (
    create_dashboard_session,
    verify_dashboard_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

SESSION_COOKIE_NAME = "dashboard_session"


class DashboardLoginRequest(BaseModel):
    password: Annotated[str, Field(min_length=1, max_length=256)]


class DashboardLoginResponse(BaseModel):
    status: str
    message: str


@router.post("/login", response_model=DashboardLoginResponse)
@limiter.limit("5/minute")
async def dashboard_login(
    request: Request,
    response: Response,
    credentials: DashboardLoginRequest,
):
    if not verify_dashboard_password(credentials.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid dashboard credentials",
        )

    session_token = create_dashboard_session()

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        secure=False,  # Enable True when deployed behind HTTPS
        samesite="lax",
        max_age=60 * 60 * 8,
        path="/",
    )

    return DashboardLoginResponse(
        status="success",
        message="Dashboard login successful",
    )


@router.post("/logout", response_model=DashboardLoginResponse)
async def dashboard_logout(response: Response):
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        secure=False,
        samesite="lax",
        path="/",
    )

    return DashboardLoginResponse(
        status="success",
        message="Dashboard logout successful",
    )
