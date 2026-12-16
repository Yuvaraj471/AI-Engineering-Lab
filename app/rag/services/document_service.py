from pathlib import Path

from pypdf import PdfReader

from app.logger import get_logger

logger = get_logger(__name__)


class DocumentService:

    def extract_text(self, file_path: str) -> str:

        path = Path(file_path)

        if not path.exists():
            raise FileNotFoundError(f"Document not found: {file_path}")

        suffix = path.suffix.lower()

        if suffix == ".pdf":
            text = self._extract_pdf(path)

        elif suffix == ".txt":
            text = self._extract_txt(path)

        else:
            raise ValueError("Unsupported document format. Use PDF or TXT.")

        if not text.strip():
            raise ValueError("Document contains no extractable text.")

        logger.info(
            "Document text extracted successfully: %s",
            path.name,
        )

        return text.strip()

    def _extract_pdf(self, path: Path) -> str:

        reader = PdfReader(str(path))

        pages = [page.extract_text() or "" for page in reader.pages]

        return "\n".join(pages)

    def _extract_txt(self, path: Path) -> str:

        return path.read_text(
            encoding="utf-8",
            errors="replace",
        )


document_service = DocumentService()
