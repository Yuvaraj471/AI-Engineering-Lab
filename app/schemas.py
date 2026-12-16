from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class AIResponse(BaseModel):
    topic: str
    explanation: str
    difficulty: str
    key_points: list[str]


class AIRequest(BaseModel):
    message: str = Field(min_length=3, max_length=2000)

    difficulty: str = Field(
        default="Beginner",
        pattern="^(Beginner|Intermediate|Advanced)$",
    )


class MessageResponse(BaseModel):
    status: str
    original_message: str
    character_count: int


class RAGRequest(BaseModel):
    question: str = Field(
        min_length=3,
        max_length=2000,
    )

    limit: int = Field(
        default=5,
        ge=1,
        le=10,
    )


class RAGSource(BaseModel):
    document_name: str
    chunk_index: int
    score: float


class RAGResponse(BaseModel):
    question: str
    answer: str
    sources: list[RAGSource]


class DocumentIngestionResponse(BaseModel):
    document_id: str
    document_name: str
    document_hash: str
    total_chunks: int
    stored_vectors: int
    status: str


class DocumentDeletionResponse(BaseModel):
    document_id: str
    deleted_vectors: int
    status: str


class DocumentSummary(BaseModel):
    document_id: str
    document_name: str
    document_hash: str
    chunk_count: int


class DocumentListResponse(BaseModel):
    total_documents: int
    skip: int
    limit: int
    has_next: bool
    has_previous: bool
    documents: list[DocumentSummary]


# ==========================================
# RAG EVALUATION SCHEMAS
# ==========================================


class EvaluationChunkRef(BaseModel):
    document_name: str
    chunk_index: int


class EvaluationDatasetSample(BaseModel):
    index: int
    question: str
    relevant_chunks: list[EvaluationChunkRef]


class EvaluationDatasetResponse(BaseModel):
    total_samples: int
    samples: list[EvaluationDatasetSample]


class EvaluationRunRequest(BaseModel):
    k: int = Field(default=5, ge=1, le=10)
    include_quality_scores: bool = True
    sample_indices: list[int] | None = None


class EvaluationSampleResult(BaseModel):
    index: int
    question: str
    expected_chunks: list[EvaluationChunkRef]
    retrieved_count: int
    retrieved_sources: list[RAGSource]
    precision_at_k: float
    recall_at_k: float
    mean_reciprocal_rank: float
    generated_answer: str | None = None
    relevance_score: float | None = None
    faithfulness_score: float | None = None
    relevance_status: str
    faithfulness_status: str
    quality_note: str | None = None


class EvaluationSummary(BaseModel):
    total_samples: int
    k: int
    avg_precision_at_k: float
    avg_recall_at_k: float
    avg_mrr: float
    avg_relevance_score: float | None = None
    avg_faithfulness_score: float | None = None
    relevance_evaluated_count: int
    faithfulness_evaluated_count: int


class EvaluationRunResponse(BaseModel):
    status: str
    summary: EvaluationSummary
    results: list[EvaluationSampleResult]


# ==========================================
# PLAYGROUND CONVERSATION SCHEMAS
# ==========================================


class ConversationCreateRequest(BaseModel):
    message: str = Field(
        min_length=3,
        max_length=2000,
    )

    difficulty: str = Field(
        default="Beginner",
        pattern="^(Beginner|Intermediate|Advanced)$",
    )


class ConversationMessageRequest(BaseModel):
    message: str = Field(
        min_length=3,
        max_length=2000,
    )


class ConversationMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    created_at: datetime


class ConversationResponse(BaseModel):
    id: UUID
    title: str
    difficulty: str
    created_at: datetime
    updated_at: datetime


class ConversationDetailResponse(ConversationResponse):
    messages: list[ConversationMessageResponse]
