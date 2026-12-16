import asyncio
from unittest.mock import AsyncMock, patch

import pytest

from app.rag.evaluation.evaluator import (
    evaluate_answer_relevance,
)


def test_evaluate_answer_relevance_success():

    with patch(
        "app.rag.evaluation.evaluator.generate_rag_response",
        new_callable=AsyncMock,
        return_value="0.95",
    ) as mock_generate:

        result = asyncio.run(
            evaluate_answer_relevance(
                question="What is RAG?",
                answer="RAG combines retrieval with generation.",
            )
        )

    assert result == {
        "relevance_score": 0.95,
        "status": "success",
    }

    mock_generate.assert_awaited_once()


def test_evaluate_answer_relevance_rejects_empty_question():

    with pytest.raises(
        ValueError,
        match="Evaluation question cannot be empty",
    ):
        asyncio.run(
            evaluate_answer_relevance(
                question="",
                answer="RAG combines retrieval with generation.",
            )
        )


def test_evaluate_answer_relevance_rejects_empty_answer():

    with pytest.raises(
        ValueError,
        match="Evaluation answer cannot be empty",
    ):
        asyncio.run(
            evaluate_answer_relevance(
                question="What is RAG?",
                answer="",
            )
        )


def test_evaluate_answer_relevance_rejects_invalid_score():

    with (
        patch(
            "app.rag.evaluation.evaluator.generate_rag_response",
            new_callable=AsyncMock,
            return_value="1.5",
        ),
        pytest.raises(
            ValueError,
            match="Relevance score must be between 0 and 1",
        ),
    ):

        asyncio.run(
            evaluate_answer_relevance(
                question="What is RAG?",
                answer="RAG combines retrieval with generation.",
            )
        )


def test_evaluate_answer_relevance_rejects_non_numeric_score():

    with (
        patch(
            "app.rag.evaluation.evaluator.generate_rag_response",
            new_callable=AsyncMock,
            return_value="Highly relevant",
        ),
        pytest.raises(ValueError),
    ):

        asyncio.run(
            evaluate_answer_relevance(
                question="What is RAG?",
                answer="RAG combines retrieval with generation.",
            )
        )


def test_evaluate_answer_relevance_handles_gemini_failure():

    with (
        patch(
            "app.rag.evaluation.evaluator.generate_rag_response",
            new_callable=AsyncMock,
            side_effect=RuntimeError("Gemini failure"),
        ),
        pytest.raises(
            RuntimeError,
            match="Gemini failure",
        ),
    ):

        asyncio.run(
            evaluate_answer_relevance(
                question="What is RAG?",
                answer="RAG combines retrieval with generation.",
            )
        )
