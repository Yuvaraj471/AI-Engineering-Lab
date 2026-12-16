import time

from app.logger import get_logger

logger = get_logger(__name__)


def log_execution_time(operation: str, start_time: float):

    elapsed_time = time.perf_counter() - start_time

    logger.info(
        "Performance | Operation: %s | Execution time: %.4f seconds",
        operation,
        elapsed_time,
    )

    return elapsed_time
