import time

from google import genai
from google.genai import types

from app.config import settings
from app.logger import get_logger
from app.monitoring import log_execution_time
from app.prompts.templates import build_prompt
from app.schemas import AIResponse

logger = get_logger(__name__)

client = genai.Client(api_key=settings.GEMINI_API_KEY.get_secret_value())


async def generate_response(
    prompt: str,
    difficulty: str,
    conversation_history: list[dict] | None = None,
):
    logger.info(
        "Gemini request received | Difficulty: %s | Context messages: %s",
        difficulty,
        len(conversation_history or []),
    )

    start_time = time.perf_counter()

    try:
        formatted_prompt = build_prompt(
            prompt,
            difficulty,
            conversation_history=conversation_history,
        )

        response = await client.aio.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=formatted_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AIResponse,
            ),
        )

        if not response.text:
            raise ValueError("Gemini returned an empty response")

        result = AIResponse.model_validate_json(response.text)

        logger.info("Gemini response generated successfully")

        log_execution_time("Gemini API", start_time)

        return result

    except Exception:
        logger.exception("Gemini service failed")

        raise RuntimeError("Failed to generate AI response")
