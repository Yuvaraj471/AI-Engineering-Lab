import asyncio
from unittest.mock import AsyncMock, patch

import pytest

from app.rag.evaluation.evaluator import (
    evaluate_answer_faithfulness,
)


def test_evaluate_answer_faithfulness_success():

    with patch(
        "app.rag.evaluation.evaluator.generate_rag_response",
        new_callable=AsyncMock,
        return_value="0.95",
    ) as mock_generate:

        result = asyncio.run(
            evaluate_answer_faithfulness(
                question="What is RAG?",
                context="RAG combines document retrieval with language models.",
                answer="RAG combines retrieval with language models.",
            )
        )

    assert result == {
        "faithfulness_score": 0.95,
        "status": "success",
    }

    mock_generate.assert_awaited_once()


def test_evaluate_answer_faithfulness_rejects_empty_question():

    with pytest.raises(
        ValueError,
        match="Evaluation question cannot be empty",
    ):
        asyncio.run(
            evaluate_answer_faithfulness(
                question="",
                context="RAG combines retrieval with language models.",
                answer="RAG combines retrieval with language models.",
            )
        )


def test_evaluate_answer_faithfulness_rejects_empty_context():

    with pytest.raises(
        ValueError,
        match="Evaluation context cannot be empty",
    ):
        asyncio.run(
            evaluate_answer_faithfulness(
                question="What is RAG?",
                context="",
                answer="RAG combines retrieval with language models.",
            )
        )


def test_evaluate_answer_faithfulness_rejects_empty_answer():

    with pytest.raises(
        ValueError,
        match="Evaluation answer cannot be empty",
    ):
        asyncio.run(
            evaluate_answer_faithfulness(
                question="What is RAG?",
                context="RAG combines retrieval with language models.",
                answer="",
            )
        )


def test_evaluate_answer_faithfulness_rejects_invalid_score():

    with (
        patch(
            "app.rag.evaluation.evaluator.generate_rag_response",
            new_callable=AsyncMock,
            return_value="1.5",
        ),
        pytest.raises(
            ValueError,
            match="Faithfulness score must be between 0 and 1",
        ),
    ):

        asyncio.run(
            evaluate_answer_faithfulness(
                question="What is RAG?",
                context="RAG combines retrieval with language models.",
                answer="RAG combines retrieval with language models.",
            )
        )


def test_evaluate_answer_faithfulness_handles_gemini_failure():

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
            evaluate_answer_faithfulness(
                question="What is RAG?",
                context="RAG combines retrieval with language models.",
                answer="RAG combines retrieval with language models.",
            )
        )
