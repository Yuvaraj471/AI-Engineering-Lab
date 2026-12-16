import time
import uuid

from app.logger import get_logger

logger = get_logger(__name__)


class RequestLoggingMiddleware:

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):

        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        start_time = time.perf_counter()
        request_id = str(uuid.uuid4())

        scope.setdefault("state", {})["request_id"] = request_id

        logger.info(
            "Incoming request | Method: %s | Path: %s",
            scope["method"],
            scope["path"],
            extra={"request_id": request_id},
        )

        async def send_with_request_id(message):

            if message["type"] == "http.response.start":
                headers = [
                    (key, value)
                    for key, value in message.get("headers", [])
                    if key.lower() != b"x-request-id"
                ]

                headers.append((b"x-request-id", request_id.encode("utf-8")))

                message["headers"] = headers

                elapsed = time.perf_counter() - start_time

                logger.info(
                    "Request completed | Status: %s | Time: %.2f seconds",
                    message["status"],
                    elapsed,
                    extra={"request_id": request_id},
                )

            await send(message)

        await self.app(scope, receive, send_with_request_id)
