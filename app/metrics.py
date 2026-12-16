import threading

from app.logger import get_logger

logger = get_logger(__name__)


class APIMetrics:

    def __init__(self):
        self.total_requests = 0
        self.successful_requests = 0
        self.failed_requests = 0
        self.total_response_time = 0.0
        self.max_response_time = 0.0
        self.ai_service_failures = 0
        self.status_codes = {}
        self.lock = threading.Lock()

    def record_request(
        self,
        success: bool,
        response_time: float,
        status_code: int | None = None,
        ai_service_failure: bool = False,
    ):
        with self.lock:
            self.total_requests += 1
            self.total_response_time += response_time

            self.max_response_time = max(
                self.max_response_time,
                response_time,
            )

            if success:
                self.successful_requests += 1
            else:
                self.failed_requests += 1

            if status_code is not None:
                self.status_codes[status_code] = (
                    self.status_codes.get(status_code, 0) + 1
                )

            if ai_service_failure:
                self.ai_service_failures += 1

            logger.info(
                "API metrics updated",
                extra={
                    "total_requests": self.total_requests,
                    "successful_requests": self.successful_requests,
                    "failed_requests": self.failed_requests,
                },
            )

    def get_metrics(self):
        with self.lock:
            average_response_time = (
                self.total_response_time / self.total_requests
                if self.total_requests > 0
                else 0.0
            )

            error_rate = (
                self.failed_requests / self.total_requests * 100
                if self.total_requests > 0
                else 0.0
            )

            return {
                "total_requests": self.total_requests,
                "successful_requests": self.successful_requests,
                "failed_requests": self.failed_requests,
                "average_response_time": round(
                    average_response_time,
                    4,
                ),
                "max_response_time": round(
                    self.max_response_time,
                    4,
                ),
                "error_rate_percentage": round(
                    error_rate,
                    2,
                ),
                "ai_service_failures": self.ai_service_failures,
                "status_codes": dict(self.status_codes),
            }

    def reset(self):
        with self.lock:
            self.total_requests = 0
            self.successful_requests = 0
            self.failed_requests = 0
            self.total_response_time = 0.0
            self.max_response_time = 0.0
            self.ai_service_failures = 0
            self.status_codes = {}


api_metrics = APIMetrics()
