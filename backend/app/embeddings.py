"""LangChain Embeddings wrapper enforcing E5 'passage:' and 'query:' prefixes."""

from __future__ import annotations

from langchain_core.embeddings import Embeddings
from langchain_huggingface import HuggingFaceEmbeddings

DEFAULT_EMBEDDING_MODEL = "intfloat/multilingual-e5-small"
EMBEDDING_DIM = 384


def format_passage_text(text: str) -> str:
    """Format a policy passage with the required E5 'passage:' prefix."""
    stripped = text.strip()
    if stripped.lower().startswith("passage:"):
        return stripped
    return f"passage: {stripped}"


def format_query_text(complaint: str) -> str:
    """Format a user complaint with the required E5 'query:' prefix."""
    stripped = complaint.strip()
    if stripped.lower().startswith("query:"):
        return stripped
    return f"query: {stripped}"


class E5HuggingFaceEmbeddings(Embeddings):
    """LangChain Embeddings adapter for multilingual-e5 models."""

    def __init__(
        self,
        model_name: str = DEFAULT_EMBEDDING_MODEL,
        *,
        inner: Embeddings | None = None,
    ) -> None:
        self.model_name = model_name
        self._inner: Embeddings = inner or HuggingFaceEmbeddings(
            model_name=model_name,
            encode_kwargs={"normalize_embeddings": True},
        )

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        formatted = [format_passage_text(text) for text in texts]
        return self._inner.embed_documents(formatted)

    def embed_query(self, text: str) -> list[float]:
        return self._inner.embed_query(format_query_text(text))
