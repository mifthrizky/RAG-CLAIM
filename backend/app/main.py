"""FastAPI application for RAG-Claim (POST /api/claims/check)."""

from __future__ import annotations

from datetime import date
from functools import lru_cache
import logging
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from app.calculator import calculate_service_state, calculate_warranty
from app.guardrail import apply_guardrails
from app.llm import (
    GroqLLMService,
    LLMServiceProtocol,
    QuotaExhaustedError,
    ServiceUnavailableError,
)
from app.retriever import (
    ClauseRetrieverProtocol,
    PineconeClauseRetriever,
    RetrieverError,
)
from app.safety import detect_safety_warnings
from app.schemas import (
    ApiError,
    ClaimCheckData,
    ClaimCheckRequest,
    ClaimCheckResponse,
    get_jakarta_today,
)

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _get_default_retriever() -> ClauseRetrieverProtocol:
    from app.config import settings

    return PineconeClauseRetriever(
        pinecone_api_key=settings.pinecone_api_key,
        index_name=settings.pinecone_index_name,
        embedding_model=settings.embedding_model,
    )


@lru_cache(maxsize=1)
def _get_default_llm() -> LLMServiceProtocol:
    from app.config import settings

    return GroqLLMService(
        api_key=settings.groq_api_key,
        model=settings.groq_model,
    )


def get_today() -> date:
    """Dependency returning current date in Asia/Jakarta (injectable in tests)."""
    return get_jakarta_today()


def get_retriever() -> ClauseRetrieverProtocol:
    """Dependency returning clause retriever (injectable in tests)."""
    return _get_default_retriever()


def get_llm_service() -> LLMServiceProtocol:
    """Dependency returning LLM assessment service (injectable in tests)."""
    return _get_default_llm()


def _error_response(
    status_code: int,
    error: ApiError,
) -> JSONResponse:
    payload = ClaimCheckResponse(data=None, error=error)
    return JSONResponse(
        status_code=status_code,
        content=payload.model_dump(mode="json", exclude_none=False),
    )


app = FastAPI(
    title="RAG-Claim API",
    version="0.1.0",
    description="Bilingual motorcycle warranty claim pre-assessment API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    details = "; ".join(
        f"{'.'.join(str(p) for p in err.get('loc', ()))}: {err.get('msg', 'invalid')}"
        for err in exc.errors()
    )
    return _error_response(
        status_code=422,
        error=ApiError(
            code="INVALID_INPUT",
            message=details or "Request validation failed.",
        ),
    )


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/api/claims/check",
    response_model=ClaimCheckResponse,
)
async def check_claim(
    request: Request,
    today: Annotated[date, Depends(get_today)],
    retriever: Annotated[ClauseRetrieverProtocol, Depends(get_retriever)],
    llm_service: Annotated[LLMServiceProtocol, Depends(get_llm_service)],
) -> JSONResponse:
    """Evaluate a motorcycle warranty claim."""
    try:
        raw_body = await request.json()
    except Exception:
        return _error_response(
            status_code=422,
            error=ApiError(
                code="INVALID_INPUT",
                message="Request body must be valid JSON.",
            ),
        )

    try:
        payload = ClaimCheckRequest.model_validate(raw_body, context={"today": today})
    except ValidationError as exc:
        details = "; ".join(
            f"{'.'.join(str(p) for p in err.get('loc', ()))}: {err.get('msg', 'invalid')}"
            for err in exc.errors()
        )
        return _error_response(
            status_code=422,
            error=ApiError(
                code="INVALID_INPUT",
                message=details or "Input validation failed.",
            ),
        )

    # Step 3: Deterministic warranty & service calculation
    warranty = calculate_warranty(
        purchase_date=payload.purchase_date,
        odometer_km=payload.odometer_km,
        today=today,
    )
    service_state = calculate_service_state(
        purchase_date=payload.purchase_date,
        odometer_km=payload.odometer_km,
        last_service=payload.last_service,
        today=today,
    )

    # Step 4: Deterministic bilingual safety detection
    safety_warnings = detect_safety_warnings(payload.complaint)

    # Step 5: Retrieve top-5 matching clauses + mandatory policy clauses
    try:
        retrieved_clauses = retriever.retrieve(
            complaint=payload.complaint,
            category=payload.category,
        )
    except RetrieverError as exc:
        logger.warning("Retriever unavailable: %s", exc)
        return _error_response(
            status_code=503,
            error=ApiError(
                code="SERVICE_UNAVAILABLE",
                message="Clause retrieval service is temporarily unavailable.",
                safety_warnings=safety_warnings or None,
            ),
        )

    # Step 6: LLM structured assessment with E3-E6 retry/error rules and E8 isolation
    try:
        llm_assessment = llm_service.assess(
            lang=payload.lang,
            category=payload.category,
            complaint=payload.complaint,
            has_modification=payload.has_modification,
            modification_note=payload.modification_note,
            warranty=warranty,
            service_state=service_state,
            clauses=retrieved_clauses,
        )
    except QuotaExhaustedError as exc:
        return _error_response(
            status_code=503,
            error=ApiError(
                code="QUOTA_EXHAUSTED",
                message=str(exc),
                safety_warnings=safety_warnings or None,
            ),
        )
    except ServiceUnavailableError as exc:
        return _error_response(
            status_code=503,
            error=ApiError(
                code="SERVICE_UNAVAILABLE",
                message=str(exc),
                safety_warnings=safety_warnings or None,
            ),
        )

    # Step 7: Deterministic guardrails
    guardrail_result = apply_guardrails(
        assessment=llm_assessment,
        retrieved_clauses=retrieved_clauses,
        warranty=warranty,
        service_state=service_state,
        has_modification=payload.has_modification,
    )

    # Step 8: Unified 200 envelope
    data = ClaimCheckData(
        status=guardrail_result.status,
        component=guardrail_result.component,
        explanation=guardrail_result.explanation,
        next_steps=guardrail_result.next_steps,
        warranty=warranty,
        checked_on=today,
        service_state=service_state,
        safety_warnings=safety_warnings,
        clauses=guardrail_result.clauses,
        corrected=guardrail_result.corrected,
        correction_reason=guardrail_result.correction_reason,
    )
    envelope = ClaimCheckResponse(data=data, error=None)
    return JSONResponse(status_code=200, content=envelope.model_dump(mode="json"))


# Serve built React frontend (frontend/dist/) when present
FRONTEND_DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if FRONTEND_DIST_DIR.is_dir():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/", include_in_schema=False)
    def serve_frontend_index() -> FileResponse:
        return FileResponse(FRONTEND_DIST_DIR / "index.html")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend_static(full_path: str):
        if full_path.startswith("api/"):
            return _error_response(
                status_code=404,
                error=ApiError(code="INVALID_INPUT", message=f"Unknown API endpoint: /{full_path}"),
            )
        candidate = (FRONTEND_DIST_DIR / full_path).resolve()
        if candidate.is_file() and FRONTEND_DIST_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST_DIR / "index.html")
