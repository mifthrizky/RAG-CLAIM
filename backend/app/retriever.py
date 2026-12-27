"""LangChain Pinecone clause retriever using intfloat/multilingual-e5-small."""

from __future__ import annotations

import logging
from typing import Any, Protocol

from langchain_core.documents import Document
from langchain_pinecone import PineconeVectorStore

from app.embeddings import E5HuggingFaceEmbeddings, format_query_text
from app.schemas import Category, Clause

logger = logging.getLogger(__name__)

MANDATORY_CLAUSE_CODES: tuple[str, ...] = ("KG-1.1", "KG-2.1", "KG-3.1")
DEFAULT_TOP_K = 5


class RetrieverError(RuntimeError):
    """Raised when embedding or Pinecone retrieval fails."""


class ClauseRetrieverProtocol(Protocol):
    """Protocol for dependency injection / mocking in tests."""

    def retrieve(self, complaint: str, category: Category, top_k: int = DEFAULT_TOP_K) -> list[Clause]:
        ...


def _metadata_to_clause(metadata: dict[str, object], text_override: str | None = None) -> Clause:
    return Clause(
        code=str(metadata["code"]),
        title=str(metadata["title"]),
        category=str(metadata["category"]),  # type: ignore[arg-type]
        text=text_override if text_override is not None else str(metadata["text"]),
        source=str(metadata["source"]),
    )


def _document_to_clause(doc: Document) -> Clause:
    return _metadata_to_clause(doc.metadata, text_override=doc.page_content)


class PineconeClauseRetriever:
    """Lazy-initialized LangChain PineconeVectorStore retriever with mandatory clause injection."""

    def __init__(
        self,
        pinecone_api_key: str,
        index_name: str,
        embedding_model: str,
        mandatory_codes: tuple[str, ...] = MANDATORY_CLAUSE_CODES,
        *,
        vector_store: Any | None = None,
        index: Any | None = None,
    ) -> None:
        self._api_key = pinecone_api_key
        self._index_name = index_name
        self._embedding_model_name = embedding_model
        self._mandatory_codes = mandatory_codes
        self._embeddings: E5HuggingFaceEmbeddings | None = None
        self._index: Any | None = index
        self._vector_store: Any | None = vector_store

    def _get_embeddings(self) -> E5HuggingFaceEmbeddings:
        if self._embeddings is None:
            self._embeddings = E5HuggingFaceEmbeddings(self._embedding_model_name)
        return self._embeddings

    def _get_index(self) -> Any:
        if self._index is None:
            from pinecone import Pinecone

            pc = Pinecone(api_key=self._api_key)
            self._index = pc.Index(self._index_name)
        return self._index

    def _get_vector_store(self) -> Any:
        if self._vector_store is None:
            self._vector_store = PineconeVectorStore(
                index=self._get_index(),
                embedding=self._get_embeddings(),
                text_key="text",
            )
        return self._vector_store

    def retrieve(
        self,
        complaint: str,
        category: Category,
        top_k: int = DEFAULT_TOP_K,
    ) -> list[Clause]:
        """Fetch top-k category-filtered clauses via LangChain PineconeVectorStore plus mandatory clauses."""
        try:
            vector_store = self._get_vector_store()
            docs: list[Document] = vector_store.similarity_search(
                query=complaint,
                k=top_k,
                filter={"category": {"$in": [category, "semua"]}},
            )
            index = self._get_index()
            fetch_resp = index.fetch(ids=list(self._mandatory_codes))
        except Exception as exc:
            logger.exception("LangChain Pinecone retrieval failed")
            raise RetrieverError(f"Failed to retrieve clauses from Pinecone: {exc}") from exc

        results: list[Clause] = []
        seen_codes: set[str] = set()

        for doc in docs or []:
            try:
                clause = _document_to_clause(doc)
            except Exception:
                logger.warning("Skipping malformed LangChain Document metadata: %s", doc.metadata)
                continue
            if clause.code not in seen_codes:
                seen_codes.add(clause.code)
                results.append(clause)

        fetched_vectors = getattr(fetch_resp, "vectors", None)
        if fetched_vectors is None and isinstance(fetch_resp, dict):
            fetched_vectors = fetch_resp.get("vectors", {})

        if isinstance(fetched_vectors, dict):
            for code in self._mandatory_codes:
                if code in seen_codes:
                    continue
                record = fetched_vectors.get(code)
                if record is None:
                    continue
                meta = getattr(record, "metadata", None)
                if meta is None and isinstance(record, dict):
                    meta = record.get("metadata")
                if not isinstance(meta, dict):
                    continue
                try:
                    clause = _metadata_to_clause(meta)
                except Exception:
                    logger.warning("Skipping malformed mandatory clause metadata: %s", meta)
                    continue
                seen_codes.add(clause.code)
                results.append(clause)

        return results


__all__ = [
    "ClauseRetrieverProtocol",
    "DEFAULT_TOP_K",
    "MANDATORY_CLAUSE_CODES",
    "PineconeClauseRetriever",
    "RetrieverError",
    "format_query_text",
]
