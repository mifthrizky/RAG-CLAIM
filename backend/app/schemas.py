"""Pydantic schemas and API contracts for RAG-Claim"""

from __future__ import annotations

from datetime import date, datetime
import re
from typing import Literal
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, Field, ValidationInfo, field_validator, model_validator

JAKARTA_TZ = ZoneInfo("Asia/Jakarta")

Lang = Literal["id", "en"]
Category = Literal["matic", "bebek", "sport"]
ClauseCategory = Literal["matic", "bebek", "sport", "semua"]
ComponentType = Literal["engine", "electrical", "frame", "battery"]
ClaimStatus = Literal["LIKELY_COVERED", "LIKELY_NOT_COVERED", "NEEDS_CHECK"]
WarrantyState = Literal["ACTIVE", "EXPIRED", "UNKNOWN"]
ServiceState = Literal["OK", "OVERDUE", "UNKNOWN"]
SafetyWarningCode = Literal["BRAKE", "FUEL_LEAK", "ELECTRICAL_BURN"]
CorrectionReason = Literal[
    "WARRANTY_EXPIRED",
    "SERVICE_OVERDUE",
    "INCOMPLETE_DATA",
    "MODIFICATION",
    "NO_BASIS",
]
ErrorCode = Literal["INVALID_INPUT", "QUOTA_EXHAUSTED", "SERVICE_UNAVAILABLE"]

CLAUSE_CODE_RE = re.compile(r"^(KG|FAQ|PP)-\d+(?:\.\d+)?$")


def get_jakarta_today() -> date:
    """Return current calendar date in Asia/Jakarta timezone."""
    return datetime.now(JAKARTA_TZ).date()


def _resolve_today(info: ValidationInfo) -> date:
    if isinstance(info.context, dict):
        injected = info.context.get("today")
        if isinstance(injected, date) and not isinstance(injected, datetime):
            return injected
    return get_jakarta_today()


def _reject_bool_int(value: object) -> object:
    if isinstance(value, bool):
        raise ValueError("Boolean value is not allowed for integer fields.")
    return value


class Clause(BaseModel):
    """Policy clause stored as a vector record in Pinecone."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    code: str = Field(..., min_length=3, max_length=32)
    title: str = Field(..., min_length=1, max_length=200)
    category: ClauseCategory
    text: str = Field(..., min_length=1)
    source: str = Field(..., min_length=5, max_length=120)

    @field_validator("code")
    @classmethod
    def validate_code_prefix(cls, value: str) -> str:
        if not CLAUSE_CODE_RE.match(value):
            raise ValueError(
                f"Invalid clause code '{value}'. Must start with KG-, FAQ-, or PP- followed by digits."
            )
        return value

    @field_validator("source")
    @classmethod
    def validate_source_pdf(cls, value: str) -> str:
        if not value.lower().endswith(".pdf"):
            raise ValueError("Clause source must be a .pdf filename.")
        return value


class LastServiceInput(BaseModel):
    """Last periodic service details submitted by workshop staff."""

    model_config = ConfigDict(extra="forbid")

    date: date
    km: int = Field(..., ge=0, le=999_999)

    @field_validator("km", mode="before")
    @classmethod
    def check_km_not_bool(cls, value: object) -> object:
        return _reject_bool_int(value)


class ClaimCheckRequest(BaseModel):
    """Request payload for POST /api/claims/check."""

    model_config = ConfigDict(extra="forbid")

    lang: Lang
    category: Category
    purchase_date: date | None = None
    odometer_km: int = Field(..., ge=0, le=999_999)
    last_service: LastServiceInput | None = None
    has_modification: bool
    modification_note: str | None = Field(default=None, max_length=300)
    complaint: str = Field(..., min_length=10, max_length=1000)

    @field_validator("odometer_km", mode="before")
    @classmethod
    def check_odometer_not_bool(cls, value: object) -> object:
        return _reject_bool_int(value)

    @field_validator("modification_note", mode="before")
    @classmethod
    def normalize_modification_note(cls, value: object) -> object:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped if stripped else None
        return value

    @field_validator("complaint", mode="before")
    @classmethod
    def strip_complaint(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @model_validator(mode="after")
    def validate_temporal_and_mileage_rules(
        self, info: ValidationInfo
    ) -> ClaimCheckRequest:
        today = _resolve_today(info)

        if self.purchase_date is not None and self.purchase_date > today:
            raise ValueError("purchase_date cannot be in the future.")

        if self.last_service is not None:
            if self.last_service.date > today:
                raise ValueError("last_service.date cannot be in the future.")
            if (
                self.purchase_date is not None
                and self.last_service.date < self.purchase_date
            ):
                raise ValueError(
                    "last_service.date cannot be earlier than purchase_date."
                )
            if self.last_service.km > self.odometer_km:
                raise ValueError("last_service.km cannot exceed odometer_km.")

        return self


class LLMAssessment(BaseModel):
    """Structured output schema expected from Groq LLM before guardrails."""

    model_config = ConfigDict(extra="forbid")

    status: ClaimStatus
    component: ComponentType | None = None
    explanation: str | None = None
    next_steps: list[str] = Field(default_factory=list)
    clause_codes: list[str] = Field(default_factory=list)

    @field_validator("explanation", mode="before")
    @classmethod
    def normalize_explanation(cls, value: object) -> object:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped if stripped else None
        return value

    @field_validator("next_steps", mode="after")
    @classmethod
    def clean_next_steps(cls, steps: list[str]) -> list[str]:
        return [s.strip() for s in steps if s.strip()]

    @field_validator("clause_codes", mode="after")
    @classmethod
    def clean_clause_codes(cls, codes: list[str]) -> list[str]:
        cleaned: list[str] = []
        for raw in codes:
            token = raw.strip().strip("[]").strip().upper()
            if token:
                cleaned.append(token)
        return cleaned


class ComponentWarranty(BaseModel):
    """Calculated warranty status for a single component."""

    model_config = ConfigDict(extra="forbid")

    state: WarrantyState
    expires_on: date | None
    km_limit: int = Field(..., gt=0)


class WarrantyMap(BaseModel):
    """Calculated warranty status across all four components."""

    model_config = ConfigDict(extra="forbid")

    engine: ComponentWarranty
    electrical: ComponentWarranty
    frame: ComponentWarranty
    battery: ComponentWarranty


class ClauseRef(BaseModel):
    """Clause summary returned to the frontend inside data.clauses."""

    model_config = ConfigDict(extra="forbid")

    code: str
    title: str
    text: str


class ClaimCheckData(BaseModel):
    """Success payload returned inside { data: ..., error: null }."""

    model_config = ConfigDict(extra="forbid")

    status: ClaimStatus
    component: ComponentType | None
    explanation: str | None
    next_steps: list[str]
    warranty: WarrantyMap
    checked_on: date
    service_state: ServiceState
    safety_warnings: list[SafetyWarningCode]
    clauses: list[ClauseRef]
    corrected: bool
    correction_reason: CorrectionReason | None


class ApiError(BaseModel):
    """Error detail returned inside { data: null, error: ... }."""

    model_config = ConfigDict(extra="forbid")

    code: ErrorCode
    message: str
    safety_warnings: list[SafetyWarningCode] | None = None


class ClaimCheckResponse(BaseModel):
    """Unified API envelope: exactly one of data or error must be non-null."""

    model_config = ConfigDict(extra="forbid")

    data: ClaimCheckData | None = None
    error: ApiError | None = None

    @model_validator(mode="after")
    def validate_exclusive_envelope(self) -> ClaimCheckResponse:
        if (self.data is None) == (self.error is None):
            raise ValueError("Exactly one of 'data' or 'error' must be non-null.")
        return self
