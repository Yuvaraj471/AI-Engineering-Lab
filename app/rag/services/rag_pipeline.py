import time

from app.logger import get_logger
from app.monitoring import log_execution_time
from app.rag.services.context_builder_service import (
    context_builder_service,
)
from app.rag.services.rag_gemini_service import generate_rag_response
from app.rag.services.retrieval_service import retrieval_service
from app.rag.utils.rag_prompt import build_rag_prompt

logger = get_logger(__name__)


class RAGPipeline:

    async def ask(
        self,
        question: str,
        limit: int = 5,
    ) -> dict:

        if not question or not question.strip():
            raise ValueError("Question cannot be empty")

        pipeline_start_time = time.perf_counter()

        logger.info("RAG pipeline started")

        try:
            retrieval_start_time = time.perf_counter()

            retrieved_chunks = retrieval_service.search(
                query=question,
                limit=limit,
            )

            retrieval_latency = log_execution_time(
                "RAG Retrieval",
                retrieval_start_time,
            )

            if not retrieved_chunks:
                logger.info("RAG pipeline completed without relevant chunks")

                return {
                    "question": question,
                    "answer": (
                        "No relevant information was found "
                        "in the uploaded documents."
                    ),
                    "sources": [],
                }

            context, included_chunks = context_builder_service.build_context(
                retrieved_chunks
            )

            if not context or not included_chunks:
                logger.info("RAG pipeline completed without usable context")

                return {
                    "question": question,
                    "answer": (
                        "No relevant information was found "
                        "in the uploaded documents."
                    ),
                    "sources": [],
                }

            prompt = build_rag_prompt(
                question=question,
                context=context,
            )

            answer = await generate_rag_response(prompt)

            sources = [
                {
                    "document_name": chunk["document_name"],
                    "chunk_index": chunk["chunk_index"],
                    "score": chunk["score"],
                }
                for chunk in included_chunks
            ]

            logger.info(
                "RAG pipeline completed successfully with %s sources",
                len(sources),
            )

            return {
                "question": question,
                "answer": answer,
                "sources": sources,
            }

        except Exception:
            logger.exception("RAG pipeline failed")
            raise

        finally:
            total_latency = log_execution_time(
                "Total RAG Pipeline",
                pipeline_start_time,
            )

            logger.info(
                "RAG latency summary | Retrieval: %.4f seconds | Total: %.4f seconds",
                retrieval_latency if "retrieval_latency" in locals() else 0.0,
                total_latency,
            )


rag_pipeline = RAGPipeline()
