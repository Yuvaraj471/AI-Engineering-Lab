from app.logger import get_logger
from app.rag.evaluation.dataset import EVALUATION_DATASET
from app.rag.evaluation.evaluator import (
    evaluate_answer_faithfulness,
    evaluate_answer_relevance,
)
from app.rag.evaluation.metrics import (
    mean_reciprocal_rank,
    precision_at_k,
    recall_at_k,
)
from app.rag.services.context_builder_service import context_builder_service
from app.rag.services.rag_gemini_service import generate_rag_response
from app.rag.services.retrieval_service import retrieval_service
from app.rag.utils.rag_prompt import build_rag_prompt

logger = get_logger(__name__)


def get_evaluation_dataset() -> dict:
    """Return the configured RAG evaluation benchmark dataset."""
    samples = []

    for index, sample in enumerate(EVALUATION_DATASET):
        samples.append(
            {
                "index": index,
                "question": sample["question"],
                "relevant_chunks": [
                    {
                        "document_name": doc_name,
                        "chunk_index": chunk_index,
                    }
                    for doc_name, chunk_index in sample["relevant_chunks"]
                ],
            }
        )

    return {
        "total_samples": len(samples),
        "samples": samples,
    }


def _select_samples(sample_indices: list[int] | None) -> list[tuple[int, dict]]:
    total = len(EVALUATION_DATASET)

    if sample_indices is None:
        return list(enumerate(EVALUATION_DATASET))

    if not sample_indices:
        raise ValueError("sample_indices cannot be empty when provided")

    seen: set[int] = set()
    selected: list[tuple[int, dict]] = []

    for index in sample_indices:
        if index < 0 or index >= total:
            raise ValueError(f"Sample index {index} is out of range (0..{total - 1})")
        if index in seen:
            raise ValueError(f"Duplicate sample index: {index}")
        seen.add(index)
        selected.append((index, EVALUATION_DATASET[index]))

    return selected


async def run_evaluation(
    k: int = 5,
    include_quality_scores: bool = True,
    sample_indices: list[int] | None = None,
) -> dict:
    """Run retrieval and optional Gemini quality evaluation over benchmark samples."""
    if k <= 0:
        raise ValueError("k must be greater than zero")

    selected_samples = _select_samples(sample_indices)
    results = []
    relevance_scores: list[float] = []
    faithfulness_scores: list[float] = []

    for sample_index, sample in selected_samples:
        question = sample["question"]
        relevant_chunks = sample["relevant_chunks"]

        retrieved_chunks = retrieval_service.search(
            query=question,
            limit=k,
        )

        precision = round(
            precision_at_k(retrieved_chunks, relevant_chunks, k=k),
            4,
        )
        recall = round(
            recall_at_k(retrieved_chunks, relevant_chunks, k=k),
            4,
        )
        mrr = round(
            mean_reciprocal_rank(retrieved_chunks, relevant_chunks, k=k),
            4,
        )

        retrieved_sources = [
            {
                "document_name": chunk["document_name"],
                "chunk_index": chunk["chunk_index"],
                "score": chunk["score"],
            }
            for chunk in retrieved_chunks
        ]

        generated_answer: str | None = None
        relevance_score: float | None = None
        faithfulness_score: float | None = None
        relevance_status = "unavailable"
        faithfulness_status = "unavailable"
        quality_notes: list[str] = []

        if not include_quality_scores:
            relevance_status = "skipped"
            faithfulness_status = "skipped"
            quality_notes.append("Quality scoring skipped by request")
        elif not retrieved_chunks:
            quality_notes.append(
                "No relevant document chunks retrieved for answer generation"
            )
        else:
            context, included_chunks = context_builder_service.build_context(
                retrieved_chunks
            )

            if not context or not included_chunks:
                quality_notes.append("Retrieved chunks produced no usable context")
            else:
                try:
                    prompt = build_rag_prompt(
                        question=question,
                        context=context,
                    )
                    generated_answer = await generate_rag_response(prompt)
                except Exception:
                    logger.exception(
                        "Evaluation answer generation failed for sample %s",
                        sample_index,
                    )
                    quality_notes.append("Answer generation unavailable")

                if generated_answer:
                    try:
                        rel_result = await evaluate_answer_relevance(
                            question=question,
                            answer=generated_answer,
                        )
                        relevance_score = round(
                            float(rel_result["relevance_score"]),
                            4,
                        )
                        relevance_status = "evaluated"
                        relevance_scores.append(relevance_score)
                    except Exception:
                        logger.exception(
                            "Relevance evaluation failed for sample %s",
                            sample_index,
                        )
                        relevance_status = "unavailable"
                        quality_notes.append("Relevance scoring unavailable")

                    try:
                        faith_result = await evaluate_answer_faithfulness(
                            question=question,
                            context=context,
                            answer=generated_answer,
                        )
                        faithfulness_score = round(
                            float(faith_result["faithfulness_score"]),
                            4,
                        )
                        faithfulness_status = "evaluated"
                        faithfulness_scores.append(faithfulness_score)
                    except Exception:
                        logger.exception(
                            "Faithfulness evaluation failed for sample %s",
                            sample_index,
                        )
                        faithfulness_status = "unavailable"
                        quality_notes.append("Faithfulness scoring unavailable")

        results.append(
            {
                "index": sample_index,
                "question": question,
                "expected_chunks": [
                    {
                        "document_name": doc_name,
                        "chunk_index": chunk_index,
                    }
                    for doc_name, chunk_index in relevant_chunks
                ],
                "retrieved_count": len(retrieved_chunks),
                "retrieved_sources": retrieved_sources,
                "precision_at_k": precision,
                "recall_at_k": recall,
                "mean_reciprocal_rank": mrr,
                "generated_answer": generated_answer,
                "relevance_score": relevance_score,
                "faithfulness_score": faithfulness_score,
                "relevance_status": relevance_status,
                "faithfulness_status": faithfulness_status,
                "quality_note": "; ".join(quality_notes) if quality_notes else None,
            }
        )

    total_samples = len(results)

    summary = {
        "total_samples": total_samples,
        "k": k,
        "avg_precision_at_k": round(
            sum(item["precision_at_k"] for item in results) / total_samples,
            4,
        )
        if total_samples
        else 0.0,
        "avg_recall_at_k": round(
            sum(item["recall_at_k"] for item in results) / total_samples,
            4,
        )
        if total_samples
        else 0.0,
        "avg_mrr": round(
            sum(item["mean_reciprocal_rank"] for item in results) / total_samples,
            4,
        )
        if total_samples
        else 0.0,
        "avg_relevance_score": round(
            sum(relevance_scores) / len(relevance_scores),
            4,
        )
        if relevance_scores
        else None,
        "avg_faithfulness_score": round(
            sum(faithfulness_scores) / len(faithfulness_scores),
            4,
        )
        if faithfulness_scores
        else None,
        "relevance_evaluated_count": len(relevance_scores),
        "faithfulness_evaluated_count": len(faithfulness_scores),
    }

    return {
        "status": "success",
        "summary": summary,
        "results": results,
    }
