import time

from google import genai
from google.genai import types

from app.config import settings
from app.logger import get_logger
from app.monitoring import log_execution_time

logger = get_logger(__name__)

client = genai.Client(api_key=settings.GEMINI_API_KEY.get_secret_value())


async def generate_rag_response(prompt: str) -> str:

    if not prompt or not prompt.strip():
        raise ValueError("RAG prompt cannot be empty")

    logger.info("RAG Gemini request received")

    start_time = time.perf_counter()

    try:
        response = await client.aio.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.2,
            ),
        )

        if not response.text:
            raise ValueError("Gemini returned an empty response")

        result = response.text.strip()

        logger.info("RAG Gemini response generated successfully")

        log_execution_time("RAG Gemini API", start_time)

        return result

    except Exception as exc:
        logger.exception("RAG Gemini service failed")

        raise RuntimeError("Failed to generate RAG response") from exc
