import time
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request

from app.logger import get_logger
from app.rag.evaluation.service import get_evaluation_dataset, run_evaluation
from app.rate_limiter import limiter
from app.schemas import (
    EvaluationDatasetResponse,
    EvaluationRunRequest,
    EvaluationRunResponse,
)
from app.security import verify_api_key_or_dashboard_session

router = APIRouter(prefix="/evaluation", tags=["Evaluation"])
logger = get_logger(__name__)


@router.get(
    "/dataset",
    response_model=EvaluationDatasetResponse,
    summary="Retrieve the RAG evaluation benchmark dataset",
    description="""
Return the benchmark questions and expected relevant document chunks used for RAG evaluation.

Requires either an X-API-Key header or a valid dashboard_session cookie.
""",
    responses={
        401: {"description": "Authentication required."},
    },
)
async def list_evaluation_dataset(
    auth: Annotated[str, Depends(verify_api_key_or_dashboard_session)],
):
    return get_evaluation_dataset()


@router.post(
    "/run",
    response_model=EvaluationRunResponse,
    summary="Run RAG retrieval and quality evaluation",
    description="""
Execute retrieval evaluation (Precision@K, Recall@K, MRR) and optional Gemini
answer relevance and faithfulness scoring over the benchmark dataset.

Requires either an X-API-Key header or a valid dashboard_session cookie.
""",
    responses={
        400: {"description": "Invalid evaluation parameters."},
        401: {"description": "Authentication required."},
        422: {"description": "Validation error."},
        500: {"description": "Evaluation execution failed."},
    },
)
@limiter.limit("5/minute")
async def execute_evaluation_run(
    request: Request,
    payload: EvaluationRunRequest,
    auth: Annotated[str, Depends(verify_api_key_or_dashboard_session)],
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    try:
        result = await run_evaluation(
            k=payload.k,
            include_quality_scores=payload.include_quality_scores,
            sample_indices=payload.sample_indices,
        )

        logger.info(
            "Evaluation run completed successfully",
            extra={
                "request_id": request_id,
                "total_samples": result["summary"]["total_samples"],
                "k": payload.k,
            },
        )

        return result

    except ValueError as exc:
        logger.warning(
            "Evaluation run rejected due to invalid input",
            extra={"request_id": request_id},
        )
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception:
        logger.exception(
            "Evaluation run failed",
            extra={"request_id": request_id},
        )
        raise HTTPException(
            status_code=500,
            detail="Evaluation execution failed.",
        ) from None

    finally:
        logger.info(
            "Evaluation run processing completed",
            extra={
                "request_id": request_id,
                "duration_seconds": round(
                    time.perf_counter() - start_time,
                    4,
                ),
            },
        )
