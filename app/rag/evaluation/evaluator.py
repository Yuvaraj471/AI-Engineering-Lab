from app.logger import get_logger
from app.rag.services.rag_gemini_service import generate_rag_response

logger = get_logger(__name__)


async def evaluate_answer_relevance(
    question: str,
    answer: str,
) -> dict:

    if not question or not question.strip():
        raise ValueError("Evaluation question cannot be empty")

    if not answer or not answer.strip():
        raise ValueError("Evaluation answer cannot be empty")

    evaluation_prompt = f"""
You are an AI evaluation system.

Evaluate how relevant the generated answer is to the question.

Question:
{question}

Generated Answer:
{answer}

Evaluate whether the answer directly addresses the question.

Return ONLY a numerical relevance score between 0 and 1.
Do not include explanations or additional text.

Score:
"""

    try:
        result = await generate_rag_response(evaluation_prompt)

        score = float(result.strip())

        if not 0.0 <= score <= 1.0:
            raise ValueError("Relevance score must be between 0 and 1")

        logger.info(
            "Answer relevance evaluation completed: score=%s",
            score,
        )

        return {
            "relevance_score": score,
            "status": "success",
        }

    except Exception:
        logger.exception("Answer relevance evaluation failed")
        raise


async def evaluate_answer_faithfulness(
    question: str,
    context: str,
    answer: str,
) -> dict:

    if not question or not question.strip():
        raise ValueError("Evaluation question cannot be empty")

    if not context or not context.strip():
        raise ValueError("Evaluation context cannot be empty")

    if not answer or not answer.strip():
        raise ValueError("Evaluation answer cannot be empty")

    evaluation_prompt = f"""
You are an AI faithfulness evaluation system.

Evaluate whether the generated answer is supported by the
provided context.

Question:
{question}

Retrieved Context:
{context}

Generated Answer:
{answer}

Instructions:
- Check whether the answer's factual claims are supported by the context.
- Do not use outside knowledge.
- Penalize unsupported or contradictory claims.
- Ignore harmless wording differences.

Return ONLY a numerical faithfulness score between 0 and 1.
Do not include explanations or additional text.

Score:
"""

    try:
        result = await generate_rag_response(evaluation_prompt)

        score = float(result.strip())

        if not 0.0 <= score <= 1.0:
            raise ValueError("Faithfulness score must be between 0 and 1")

        logger.info(
            "Answer faithfulness evaluation completed: score=%s",
            score,
        )

        return {
            "faithfulness_score": score,
            "status": "success",
        }

    except Exception:
        logger.exception("Answer faithfulness evaluation failed")
        raise
