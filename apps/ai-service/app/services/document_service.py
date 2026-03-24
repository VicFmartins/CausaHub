"""
document_service.py — Downloads PDFs from URLs and extracts their text content.
"""

import io

import httpx
from pypdf import PdfReader


async def extract_text_from_url(pdf_url: str, timeout: int = 30) -> str:
    """
    Downloads a PDF from `pdf_url` and returns its full text content.

    Raises:
        ValueError: if the URL does not return a PDF or content is empty.
        httpx.HTTPError: on network errors.
    """
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
        response = await client.get(pdf_url)
        response.raise_for_status()

    content_type = response.headers.get("content-type", "")
    if "pdf" not in content_type and not pdf_url.lower().endswith(".pdf"):
        raise ValueError(
            f"URL não retornou um PDF. Content-Type recebido: {content_type}"
        )

    reader = PdfReader(io.BytesIO(response.content))
    pages_text = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            pages_text.append(text.strip())

    full_text = "\n\n".join(pages_text)
    if not full_text.strip():
        raise ValueError("Não foi possível extrair texto do PDF (pode ser escaneado/imagem).")

    return full_text


def truncate_text(text: str, max_chars: int = 60_000) -> str:
    """
    Truncates text to `max_chars` to stay within Gemini context limits.
    Adds a note if truncated.
    """
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "\n\n[TEXTO TRUNCADO — documento muito longo]"
