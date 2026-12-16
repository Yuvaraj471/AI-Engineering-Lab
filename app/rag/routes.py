import time
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
)

from app.logger import get_logger
from app.rag.services.ingestion_service import ingestion_service
from app.rag.services.rag_pipeline import rag_pipeline
from app.rag.services.vector_store_service import vector_store_service
from app.rate_limiter import limiter
from app.schemas import (
    DocumentDeletionResponse,
    DocumentIngestionResponse,
    DocumentListResponse,
    RAGRequest,
    RAGResponse,
)
from app.security import verify_api_key_or_dashboard_session

router = APIRouter()
logger = get_logger(__name__)

UPLOAD_DIR = Path("uploads")
MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".txt"}


@router.get(
    "/documents",
    response_model=DocumentListResponse,
    tags=["RAG"],
    summary="List ingested documents",
    description="""
Retrieve unique ingested documents and their chunk counts from Qdrant.

Requires either an X-API-Key header or a valid dashboard_session cookie.
""",
    responses={
        401: {"description": "Authentication required."},
        422: {"description": "Invalid pagination parameters."},
        500: {"description": "Failed to retrieve documents."},
    },
)
async def list_documents(
    request: Request,
    auth: Annotated[str, Depends(verify_api_key_or_dashboard_session)],
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    try:
        all_documents = vector_store_service.list_documents()
        total_documents = len(all_documents)
        paginated_documents = all_documents[skip : skip + limit]

        logger.info(
            "Documents listed successfully",
            extra={
                "request_id": request_id,
                "total_documents": total_documents,
                "returned_documents": len(paginated_documents),
            },
        )

        return DocumentListResponse(
            total_documents=total_documents,
            skip=skip,
            limit=limit,
            has_next=skip + len(paginated_documents) < total_documents,
            has_previous=skip > 0,
            documents=paginated_documents,
        )

    except Exception:
        logger.exception(
            "Failed to list documents",
            extra={"request_id": request_id},
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve documents.",
        ) from None

    finally:
        logger.info(
            "Document listing processing completed",
            extra={
                "request_id": request_id,
                "duration_seconds": round(
                    time.perf_counter() - start_time,
                    4,
                ),
            },
        )


@router.post(
    "/documents/upload",
    response_model=DocumentIngestionResponse,
    status_code=201,
    tags=["RAG"],
    summary="Upload and ingest a document",
    description="""
Upload a PDF or TXT document for Retrieval-Augmented Generation.

Provide an existing document_id to update a document.
Omit document_id to create a new document.

Requires API-key authentication through the X-API-Key header.
Maximum file size: 10 MB.
""",
    responses={
        400: {"description": "Invalid or empty document."},
        401: {"description": "Missing or invalid API key."},
        413: {"description": "Document exceeds the 10 MB limit."},
        415: {"description": "Unsupported document format."},
        500: {"description": "Document ingestion failed."},
    },
)
@limiter.limit("5/minute")
async def upload_document(
    request: Request,
    file: Annotated[
        UploadFile,
        File(description="PDF or TXT document"),
    ],
    auth: Annotated[str, Depends(verify_api_key_or_dashboard_session)],
    document_id: Annotated[str | None, Form()] = None,
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    temporary_path = None
    destination = None

    try:
        extension = Path(file.filename or "").suffix.lower()

        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=415,
                detail="Only PDF and TXT files are supported.",
            )

        if document_id is None:
            document_id = str(uuid4())
        else:
            try:
                document_id = str(UUID(document_id))
            except ValueError as exc:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid document ID.",
                ) from exc

        UPLOAD_DIR.mkdir(
            parents=True,
            exist_ok=True,
        )

        stored_filename = f"{uuid4().hex}{extension}"
        destination = UPLOAD_DIR / stored_filename

        total_size = 0

        with NamedTemporaryFile(
            mode="wb",
            dir=UPLOAD_DIR,
            suffix=extension,
            delete=False,
        ) as temporary_file:

            temporary_path = Path(temporary_file.name)

            while chunk := await file.read(1024 * 1024):
                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Document exceeds the 10 MB limit.",
                    )

                temporary_file.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded document is empty.",
            )

        temporary_path.replace(destination)
        temporary_path = None

        result = ingestion_service.ingest_document(
            file_path=str(destination),
            document_id=document_id,
            document_name=file.filename or stored_filename,
        )

        result["document_name"] = file.filename or stored_filename

        logger.info(
            "Document uploaded successfully",
            extra={"request_id": request_id},
        )

        return result

    except HTTPException:
        logger.warning(
            "Document upload rejected",
            extra={"request_id": request_id},
        )
        raise

    except Exception:
        logger.exception(
            "Document upload failed",
            extra={"request_id": request_id},
        )

        raise HTTPException(
            status_code=500,
            detail="Document ingestion failed.",
        ) from None

    finally:
        for cleanup_path in (temporary_path, destination):
            if cleanup_path and cleanup_path.exists():
                try:
                    cleanup_path.unlink()

                except OSError:
                    logger.exception(
                        "Temporary upload file cleanup failed",
                        extra={"request_id": request_id},
                    )

        try:
            await file.close()

        except Exception:
            logger.exception(
                "Uploaded file close failed",
                extra={"request_id": request_id},
            )

        logger.info(
            "Document upload processing completed",
            extra={
                "request_id": request_id,
                "duration_seconds": round(
                    time.perf_counter() - start_time,
                    4,
                ),
            },
        )


@router.delete(
    "/documents/{document_id}",
    response_model=DocumentDeletionResponse,
    tags=["RAG"],
    summary="Delete an uploaded document",
    description="""
Delete all vector chunks belonging to a document from Qdrant.

Requires API-key authentication through the X-API-Key header.
""",
    responses={
        400: {"description": "Invalid document ID."},
        401: {"description": "Missing or invalid API key."},
        500: {"description": "Document deletion failed."},
    },
)
async def delete_document(
    document_id: str,
    request: Request,
    auth: Annotated[str, Depends(verify_api_key_or_dashboard_session)],
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    try:
        document_id = str(UUID(document_id))

        deleted_vectors = vector_store_service.delete_document(
            document_id=document_id,
        )

        status = "deleted" if deleted_vectors > 0 else "not_found"

        logger.info(
            "Document deletion completed",
            extra={
                "request_id": request_id,
                "document_id": document_id,
                "deleted_vectors": deleted_vectors,
                "status": status,
            },
        )

        return DocumentDeletionResponse(
            document_id=document_id,
            deleted_vectors=deleted_vectors,
            status=status,
        )

    except ValueError as exc:
        logger.warning(
            "Document deletion rejected due to invalid ID",
            extra={"request_id": request_id},
        )

        raise HTTPException(
            status_code=400,
            detail="Invalid document ID.",
        ) from exc

    except Exception:
        logger.exception(
            "Document deletion failed",
            extra={
                "request_id": request_id,
                "document_id": document_id,
            },
        )

        raise HTTPException(
            status_code=500,
            detail="Document deletion failed.",
        ) from None

    finally:
        logger.info(
            "Document deletion processing completed",
            extra={
                "request_id": request_id,
                "duration_seconds": round(
                    time.perf_counter() - start_time,
                    4,
                ),
            },
        )


@router.post(
    "/rag/ask",
    response_model=RAGResponse,
    tags=["RAG"],
    summary="Ask a question about uploaded documents",
    description="""
Ask a question using Retrieval-Augmented Generation.

The system retrieves relevant document chunks from Qdrant
and generates a context-aware answer using Gemini.

Requires API-key authentication through the X-API-Key header.
""",
    responses={
        401: {"description": "Missing or invalid API key."},
        422: {"description": "Invalid question or request parameters."},
        500: {"description": "RAG question processing failed."},
    },
)
@limiter.limit("5/minute")
async def ask_rag_question(
    request: Request,
    payload: RAGRequest,
    auth: Annotated[str, Depends(verify_api_key_or_dashboard_session)],
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    try:
        result = await rag_pipeline.ask(
            question=payload.question,
            limit=payload.limit,
        )

        logger.info(
            "RAG question answered successfully",
            extra={"request_id": request_id},
        )

        return result

    except Exception:
        logger.exception(
            "RAG question processing failed",
            extra={"request_id": request_id},
        )

        raise HTTPException(
            status_code=500,
            detail="RAG question processing failed.",
        ) from None

    finally:
        logger.info(
            "RAG question processing completed",
            extra={
                "request_id": request_id,
                "duration_seconds": round(
                    time.perf_counter() - start_time,
                    4,
                ),
            },
        )
