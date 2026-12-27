"""Unit tests for Pydantic schemas and PDF clause parsing (Phase 1)."""

from __future__ import annotations

from datetime import date
from pathlib import Path
import sys

from pydantic import ValidationError
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.schemas import (  # noqa: E402
    ApiError,
    ClaimCheckData,
    ClaimCheckRequest,
    ClaimCheckResponse,
    Clause,
    ClauseRef,
    ComponentWarranty,
    LLMAssessment,
    WarrantyMap,
)
from app.embeddings import format_passage_text  # noqa: E402
from scripts.ingest import clauses_to_documents, load_all_clauses  # noqa: E402

FIXED_TODAY = date(2026, 12, 26)


def test_clause_schema_valid_and_invalid_prefix() -> None:
    clause = Clause(
        code="KG-1.1",
        title="Masa Berlaku Garansi Komponen",
        category="semua",
        text="Garansi mesin berlaku 36 bulan atau 36.000 km.",
        source="ketentuan_garansi.pdf",
    )
    assert clause.code == "KG-1.1"
    assert format_passage_text(clause.text).startswith("passage: Garansi mesin")
    docs, ids = clauses_to_documents([clause])
    assert ids == ["KG-1.1"]
    assert docs[0].page_content == clause.text
    assert docs[0].metadata["code"] == "KG-1.1"

    with pytest.raises(ValidationError):
        Clause(
            code="XX-1.0",
            title="Invalid prefix",
            category="semua",
            text="Text",
            source="ketentuan_garansi.pdf",
        )

    with pytest.raises(ValidationError):
        Clause(
            code="KG-1.1",
            title="Non-PDF source",
            category="semua",
            text="Text",
            source="ketentuan_garansi.txt",
        )


def test_claim_request_valid_with_injected_today() -> None:
    req = ClaimCheckRequest.model_validate(
        {
            "lang": "id",
            "category": "matic",
            "purchase_date": "2025-12-01",
            "odometer_km": 10000,
            "last_service": {"date": "2026-10-01", "km": 8000},
            "has_modification": False,
            "modification_note": "   ",
            "complaint": "Mesin berisik kasar saat akselerasi pagi hari.",
        },
        context={"today": FIXED_TODAY},
    )
    assert req.modification_note is None
    assert req.odometer_km == 10000


@pytest.mark.parametrize(
    "bad_override",
    [
        {"purchase_date": "2026-12-27"},  # future purchase date
        {"odometer_km": -1},  # below 0
        {"odometer_km": 1_000_000},  # above 999,999
        {"odometer_km": True},  # bool rejected as int
        {"last_service": {"date": "2026-12-27", "km": 5000}},  # future service date
        {"last_service": {"date": "2025-11-01", "km": 5000}},  # service before purchase
        {"last_service": {"date": "2026-10-01", "km": 12000}},  # service km > odometer
        {"modification_note": "a" * 301},  # exceeds 300 chars
        {"complaint": "terlalu"},  # < 10 chars
        {"complaint": "   short   "},  # < 10 chars after strip
        {"complaint": "x" * 1001},  # > 1000 chars
    ],
)
def test_claim_request_validation_errors(bad_override: dict[str, object]) -> None:
    payload: dict[str, object] = {
        "lang": "id",
        "category": "matic",
        "purchase_date": "2025-12-01",
        "odometer_km": 10000,
        "last_service": {"date": "2026-10-01", "km": 8000},
        "has_modification": False,
        "modification_note": None,
        "complaint": "Mesin berisik kasar saat akselerasi pagi hari.",
    }
    payload.update(bad_override)
    with pytest.raises(ValidationError):
        ClaimCheckRequest.model_validate(payload, context={"today": FIXED_TODAY})


def test_response_envelope_exclusivity() -> None:
    warranty = WarrantyMap(
        engine=ComponentWarranty(state="ACTIVE", expires_on=date(2028, 12, 1), km_limit=36000),
        electrical=ComponentWarranty(state="ACTIVE", expires_on=date(2027, 12, 1), km_limit=24000),
        frame=ComponentWarranty(state="EXPIRED", expires_on=date(2026, 12, 1), km_limit=12000),
        battery=ComponentWarranty(state="EXPIRED", expires_on=date(2026, 6, 1), km_limit=6000),
    )
    data = ClaimCheckData(
        status="LIKELY_COVERED",
        component="engine",
        explanation="Perkiraan awal berdasarkan aturan garansi.",
        next_steps=["Lakukan pemeriksaan fisik oleh teknisi."],
        warranty=warranty,
        checked_on=FIXED_TODAY,
        service_state="OK",
        safety_warnings=[],
        clauses=[ClauseRef(code="KG-1.1", title="Masa Berlaku", text="Isi pasal.")],
        corrected=False,
        correction_reason=None,
    )
    ok_resp = ClaimCheckResponse(data=data, error=None)
    assert ok_resp.error is None

    err_resp = ClaimCheckResponse(
        data=None,
        error=ApiError(
            code="QUOTA_EXHAUSTED",
            message="Quota habis.",
            safety_warnings=["BRAKE"],
        ),
    )
    assert err_resp.data is None
    assert err_resp.error is not None
    assert err_resp.error.safety_warnings == ["BRAKE"]

    with pytest.raises(ValidationError):
        ClaimCheckResponse(data=None, error=None)

    with pytest.raises(ValidationError):
        ClaimCheckResponse(data=data, error=ApiError(code="INVALID_INPUT", message="bad"))


def test_llm_assessment_normalization() -> None:
    parsed = LLMAssessment(
        status="LIKELY_COVERED",
        component="engine",
        explanation="  Perkiraan awal...  ",
        next_steps=["  Langkah 1  ", ""],
        clause_codes=[" kg-1.1 ", "faq-02", " "],
    )
    assert parsed.explanation == "Perkiraan awal..."
    assert parsed.next_steps == ["Langkah 1"]
    assert parsed.clause_codes == ["KG-1.1", "FAQ-02"]


def test_load_all_clauses_from_generated_pdfs() -> None:
    clauses = load_all_clauses()
    assert len(clauses) == 33
    assert len({c.code for c in clauses}) == 33
    assert {c.category for c in clauses} == {"matic", "bebek", "sport", "semua"}
