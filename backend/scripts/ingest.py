"""Parse Indonesian warranty PDFs into LangChain Documents and upsert into Pinecone.

Usage:
    python backend/scripts/ingest.py                  # Full LangChain embed + Pinecone upsert
    python backend/scripts/ingest.py --dry-run        # Parse & validate PDFs only (no API calls)
    python backend/scripts/ingest.py --recreate       # Delete & recreate Pinecone index first
"""

from __future__ import annotations

import argparse
from collections import Counter
import os
from pathlib import Path
import re
import sys
import time

from dotenv import load_dotenv
from langchain_core.documents import Document
from pypdf import PdfReader

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
DEFAULT_PDF_DIR = BACKEND_DIR / "data" / "pdfs"
DEFAULT_INDEX_NAME = "rag-claim-clauses"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.embeddings import (  # noqa: E402
    DEFAULT_EMBEDDING_MODEL,
    EMBEDDING_DIM,
    E5HuggingFaceEmbeddings,
    format_passage_text,
)
from app.schemas import Clause  # noqa: E402

HEADER_FOOTER_RE = re.compile(
    r"^(?:PT NUSANTARA MOTOR UTAMA TBK \| DOC-.*|"
    r"Dokumen Resmi Bengkel - PT Nusantara Motor Utama Tbk.*|"
    r"Halaman \d+ dari \d+|"
    r"BAGIAN [IVX]+ - .*)$",
    re.IGNORECASE,
)
CLAUSE_PREFIX_RE = re.compile(r"^\[(KG|FAQ|PP)-\d+(?:\.\d+)?\]")
CLAUSE_HEADER_RE = re.compile(
    r"^\[(KG|FAQ|PP)-(\d+(?:\.\d+)?)\]\s+(.+?)\s*\|\s*Kategori:\s*(matic|bebek|sport|semua)$"
)


def parse_pdf_clauses(pdf_path: Path) -> list[Clause]:
    """Extract and validate all coded policy clauses from a single Indonesian PDF."""
    reader = PdfReader(str(pdf_path))
    raw_lines: list[str] = []

    for page in reader.pages:
        text = page.extract_text() or ""
        for raw_line in text.splitlines():
            clean = raw_line.strip()
            if not clean:
                continue
            if HEADER_FOOTER_RE.match(clean):
                continue
            if clean == "LEMBAR PENGESAHAN DOKUMEN":
                break
            raw_lines.append(clean)

    # Rejoin any clause header line that wrapped across two PDF text lines
    merged_lines: list[str] = []
    idx = 0
    while idx < len(raw_lines):
        line = raw_lines[idx]
        if CLAUSE_PREFIX_RE.match(line) and "| Kategori:" not in line:
            if idx + 1 < len(raw_lines):
                line = f"{line} {raw_lines[idx + 1]}"
                idx += 1
        merged_lines.append(line)
        idx += 1

    parsed: list[Clause] = []
    current_meta: dict[str, str] | None = None
    body_parts: list[str] = []

    def flush_current() -> None:
        if current_meta is None:
            return
        body_text = " ".join(body_parts).strip()
        parsed.append(
            Clause(
                code=current_meta["code"],
                title=current_meta["title"],
                category=current_meta["category"],  # type: ignore[arg-type]
                text=body_text,
                source=pdf_path.name,
            )
        )

    for line in merged_lines:
        match = CLAUSE_HEADER_RE.match(line)
        if match:
            flush_current()
            prefix, number, title, category = match.groups()
            current_meta = {
                "code": f"{prefix}-{number}",
                "title": title.strip(),
                "category": category,
            }
            body_parts = []
        elif current_meta is not None:
            body_parts.append(line)

    flush_current()
    return parsed


def load_all_clauses(pdf_dir: Path = DEFAULT_PDF_DIR) -> list[Clause]:
    """Load and validate all clauses across all PDFs in pdf_dir, asserting unique codes."""
    pdf_files = sorted(pdf_dir.glob("*.pdf"))
    if not pdf_files:
        raise FileNotFoundError(f"No PDF files found in {pdf_dir}")

    all_clauses: list[Clause] = []
    seen_codes: set[str] = set()

    for pdf_path in pdf_files:
        file_clauses = parse_pdf_clauses(pdf_path)
        if not file_clauses:
            raise ValueError(f"No valid clauses parsed from {pdf_path.name}")
        for clause in file_clauses:
            if clause.code in seen_codes:
                raise ValueError(
                    f"Duplicate clause code '{clause.code}' found in {pdf_path.name}"
                )
            seen_codes.add(clause.code)
            all_clauses.append(clause)

    return all_clauses


def clauses_to_documents(clauses: list[Clause]) -> tuple[list[Document], list[str]]:
    """Convert validated Clause models into LangChain Documents and deterministic IDs."""
    documents: list[Document] = []
    ids: list[str] = []
    for clause in clauses:
        documents.append(
            Document(
                page_content=clause.text,
                metadata={
                    "code": clause.code,
                    "title": clause.title,
                    "category": clause.category,
                    "source": clause.source,
                },
            )
        )
        ids.append(clause.code)
    return documents, ids


def ensure_pinecone_index(
    api_key: str,
    index_name: str,
    *,
    cloud: str = "aws",
    region: str = "us-east-1",
    recreate: bool = False,
):
    """Connect to Pinecone and create/verify the 384-dim cosine serverless index."""
    from pinecone import Pinecone, ServerlessSpec

    pc = Pinecone(api_key=api_key)

    if recreate and pc.has_index(index_name):
        print(f"Deleting existing Pinecone index '{index_name}' (--recreate)...")
        pc.delete_index(index_name)
        while pc.has_index(index_name):
            time.sleep(1.5)

    if not pc.has_index(index_name):
        print(
            f"Creating Pinecone serverless index '{index_name}' "
            f"(dim={EMBEDDING_DIM}, metric=cosine, {cloud}/{region})..."
        )
        pc.create_index(
            name=index_name,
            dimension=EMBEDDING_DIM,
            metric="cosine",
            spec=ServerlessSpec(cloud=cloud, region=region),
        )
        while not pc.describe_index(index_name).status["ready"]:
            time.sleep(1.5)
    else:
        desc = pc.describe_index(index_name)
        if desc.dimension != EMBEDDING_DIM:
            raise ValueError(
                f"Existing Pinecone index '{index_name}' has dimension {desc.dimension}, "
                f"expected {EMBEDDING_DIM}."
            )

    return pc.Index(index_name)


def upsert_clauses_via_langchain(
    index,
    clauses: list[Clause],
    model_name: str,
) -> int:
    """Embed and upsert clauses through LangChain PineconeVectorStore."""
    from langchain_pinecone import PineconeVectorStore

    embeddings = E5HuggingFaceEmbeddings(model_name=model_name)
    sample_vec = embeddings.embed_documents([format_passage_text(clauses[0].text)])[0]
    if len(sample_vec) != EMBEDDING_DIM:
        raise ValueError(
            f"Expected {EMBEDDING_DIM}-dim embeddings from '{model_name}', got {len(sample_vec)}."
        )

    vector_store = PineconeVectorStore(
        index=index,
        embedding=embeddings,
        text_key="text",
    )
    documents, ids = clauses_to_documents(clauses)
    upserted_ids = vector_store.add_documents(documents=documents, ids=ids)
    return len(upserted_ids)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Ingest RAG-Claim Indonesian warranty PDFs into Pinecone via LangChain."
    )
    parser.add_argument(
        "--pdf-dir",
        type=Path,
        default=DEFAULT_PDF_DIR,
        help="Directory containing source policy PDFs.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Parse and validate PDFs into LangChain Documents without calling Pinecone.",
    )
    parser.add_argument(
        "--recreate",
        action="store_true",
        help="Delete and recreate the Pinecone index before upserting.",
    )
    args = parser.parse_args()

    load_dotenv(REPO_ROOT / ".env")
    load_dotenv(BACKEND_DIR / ".env")

    clauses = load_all_clauses(args.pdf_dir)
    documents, ids = clauses_to_documents(clauses)
    by_source = Counter(c.source for c in clauses)
    by_category = Counter(c.category for c in clauses)

    print(f"Parsed and validated {len(clauses)} unique clauses ({len(documents)} LangChain Documents):")
    for source, count in sorted(by_source.items()):
        print(f"  - {source}: {count} clauses")
    print(f"Categories: {dict(sorted(by_category.items()))}")

    if args.dry_run:
        print(f"Dry run complete (sample IDs: {ids[:3]}). Skipped embedding and Pinecone upsert.")
        return

    pinecone_api_key = os.getenv("PINECONE_API_KEY", "").strip()
    if not pinecone_api_key:
        raise RuntimeError(
            "PINECONE_API_KEY is missing in .env. Please set it before running ingest.py."
        )

    embedding_model = (
        os.getenv("EMBEDDING_MODEL", DEFAULT_EMBEDDING_MODEL).strip()
        or DEFAULT_EMBEDDING_MODEL
    )
    index_name = (
        os.getenv("PINECONE_INDEX_NAME", DEFAULT_INDEX_NAME).strip()
        or DEFAULT_INDEX_NAME
    )
    pinecone_cloud = os.getenv("PINECONE_CLOUD", "aws").strip() or "aws"
    pinecone_region = os.getenv("PINECONE_REGION", "us-east-1").strip() or "us-east-1"

    index = ensure_pinecone_index(
        api_key=pinecone_api_key,
        index_name=index_name,
        cloud=pinecone_cloud,
        region=pinecone_region,
        recreate=args.recreate,
    )

    print(f"Embedding & upserting {len(clauses)} clauses with LangChain + '{embedding_model}'...")
    upserted = upsert_clauses_via_langchain(index, clauses, embedding_model)
    print(f"Upserted {upserted} vectors into Pinecone index '{index_name}'.")

    time.sleep(2.0)
    stats = index.describe_index_stats()
    print(f"Pinecone index total_vector_count: {stats.get('total_vector_count', 'unknown')}")


if __name__ == "__main__":
    main()
