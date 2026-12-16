from fastapi import Request
from fastapi.responses import JSONResponse

from app.logger import get_logger

logger = get_logger(__name__)


class ApplicationException(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 500,
    ):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class AIServiceException(ApplicationException):
    def __init__(
        self,
        message: str = "AI service is temporarily unavailable",
    ):
        super().__init__(message, status_code=502)


class ResourceNotFoundException(ApplicationException):
    def __init__(
        self,
        message: str = "Requested resource was not found",
    ):
        super().__init__(message, status_code=404)


async def application_exception_handler(
    request: Request,
    exc: ApplicationException,
):
    request_id = getattr(request.state, "request_id", "unknown")

    logger.warning(
        "Application error | Status: %s | Message: %s | Request ID: %s",
        exc.status_code,
        exc.message,
        request_id,
    )

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "status": "error",
            "message": exc.message,
            "request_id": request_id,
        },
    )


async def global_exception_handler(request: Request, exc: Exception):
    request_id = getattr(request.state, "request_id", "unknown")

    logger.exception(
        "Unhandled application error | Request ID: %s",
        request_id,
        exc_info=(type(exc), exc, exc.__traceback__),
    )

    return JSONResponse(
        status_code=500,
        headers={"x-request-id": request_id},
        content={
            "status": "error",
            "message": "An unexpected error occurred",
            "request_id": request_id,
        },
    )
