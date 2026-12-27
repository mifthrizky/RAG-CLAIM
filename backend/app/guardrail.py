"""Deterministic guardrail post-processor for LLM assessments."""

from __future__ import annotations

from dataclasses import dataclass

from app.schemas import (
    ClaimStatus,
    Clause,
    ClauseRef,
    ComponentType,
    CorrectionReason,
    LLMAssessment,
    ServiceState,
    WarrantyMap,
)

WARRANTY_CLAUSE_CODE = "KG-1.1"
SERVICE_CLAUSE_CODE = "KG-2.1"
MODIFICATION_CLAUSE_CODE = "KG-3.1"


@dataclass(frozen=True)
class GuardrailResult:
    status: ClaimStatus
    component: ComponentType | None
    explanation: str | None
    next_steps: list[str]
    clauses: list[ClauseRef]
    corrected: bool
    correction_reason: CorrectionReason | None


def _ensure_clause(
    selected_codes: list[str],
    code_to_add: str,
    retrieved_by_code: dict[str, Clause],
) -> None:
    if code_to_add in retrieved_by_code and code_to_add not in selected_codes:
        selected_codes.insert(0, code_to_add)


def apply_guardrails(
    assessment: LLMAssessment,
    retrieved_clauses: list[Clause],
    warranty: WarrantyMap,
    service_state: ServiceState,
    has_modification: bool,
) -> GuardrailResult:
    """Apply all 7 guardrail rules in deterministic priority order.

    Priority:
    1. Filter out any clause codes not present in retrieved_clauses.
    2. Fact-based LIKELY_NOT_COVERED overrides take highest precedence:
       - WARRANTY_EXPIRED (component warranty == EXPIRED)
       - SERVICE_OVERDUE (component == engine and service_state == OVERDUE)
    3. NEEDS_CHECK overrides:
       - INCOMPLETE_DATA (component warranty == UNKNOWN or engine service_state == UNKNOWN)
       - MODIFICATION (has_modification == True)
       - NO_BASIS (component is None, or no valid clauses remain, or LIKELY_NOT_COVERED without clauses)
    4. Whenever corrected == True, clear explanation=None and next_steps=[] so LLM prose
       never contradicts the overridden status.
    """
    retrieved_by_code: dict[str, Clause] = {c.code.upper(): c for c in retrieved_clauses}

    # Rule 1: Drop hallucinated clause codes not in retrieved results (preserve order, deduplicate)
    valid_codes: list[str] = []
    seen: set[str] = set()
    for code in assessment.clause_codes:
        upper = code.upper()
        if upper in retrieved_by_code and upper not in seen:
            seen.add(upper)
            valid_codes.append(upper)

    status: ClaimStatus = assessment.status
    component: ComponentType | None = assessment.component
    corrected = False
    correction_reason: CorrectionReason | None = None

    comp_warranty = getattr(warranty, component) if component is not None else None

    if component is not None and status == "LIKELY_NOT_COVERED" and not valid_codes:
        if comp_warranty is not None and comp_warranty.state == "EXPIRED":
            _ensure_clause(valid_codes, WARRANTY_CLAUSE_CODE, retrieved_by_code)
        elif component == "engine" and service_state == "OVERDUE":
            _ensure_clause(valid_codes, SERVICE_CLAUSE_CODE, retrieved_by_code)

    if component is None:
        # Rule 7a: component is null -> NEEDS_CHECK
        status = "NEEDS_CHECK"
        corrected = True
        correction_reason = "NO_BASIS"
    elif status == "LIKELY_COVERED" and comp_warranty is not None and comp_warranty.state == "EXPIRED":
        # Rule 2: expired warranty overrides LIKELY_COVERED -> LIKELY_NOT_COVERED
        status = "LIKELY_NOT_COVERED"
        corrected = True
        correction_reason = "WARRANTY_EXPIRED"
        _ensure_clause(valid_codes, WARRANTY_CLAUSE_CODE, retrieved_by_code)
    elif status == "LIKELY_COVERED" and component == "engine" and service_state == "OVERDUE":
        # Rule 3: overdue service voids engine warranty -> LIKELY_NOT_COVERED
        status = "LIKELY_NOT_COVERED"
        corrected = True
        correction_reason = "SERVICE_OVERDUE"
        _ensure_clause(valid_codes, SERVICE_CLAUSE_CODE, retrieved_by_code)
    elif status == "LIKELY_COVERED" and comp_warranty is not None and (
        comp_warranty.state == "UNKNOWN"
        or (component == "engine" and service_state == "UNKNOWN")
    ):
        # Rule 4: incomplete data -> NEEDS_CHECK
        status = "NEEDS_CHECK"
        corrected = True
        correction_reason = "INCOMPLETE_DATA"
        if comp_warranty.state == "UNKNOWN":
            _ensure_clause(valid_codes, WARRANTY_CLAUSE_CODE, retrieved_by_code)
        if component == "engine" and service_state == "UNKNOWN":
            _ensure_clause(valid_codes, SERVICE_CLAUSE_CODE, retrieved_by_code)
    elif status == "LIKELY_COVERED" and has_modification:
        # Rule 5: modification present -> NEEDS_CHECK
        status = "NEEDS_CHECK"
        corrected = True
        correction_reason = "MODIFICATION"
        _ensure_clause(valid_codes, MODIFICATION_CLAUSE_CODE, retrieved_by_code)
    elif status == "LIKELY_NOT_COVERED" and not valid_codes:
        # Rule 6: LIKELY_NOT_COVERED without any supporting clause -> NEEDS_CHECK
        status = "NEEDS_CHECK"
        corrected = True
        correction_reason = "NO_BASIS"
    elif not valid_codes:
        # Rule 7b: no remaining valid clauses -> NEEDS_CHECK
        status = "NEEDS_CHECK"
        corrected = True
        correction_reason = "NO_BASIS"

    clauses: list[ClauseRef] = [
        ClauseRef(
            code=retrieved_by_code[code].code,
            title=retrieved_by_code[code].title,
            text=retrieved_by_code[code].text,
        )
        for code in valid_codes
    ]

    if corrected:
        return GuardrailResult(
            status=status,
            component=component,
            explanation=None,
            next_steps=[],
            clauses=clauses,
            corrected=True,
            correction_reason=correction_reason,
        )

    return GuardrailResult(
        status=status,
        component=component,
        explanation=assessment.explanation,
        next_steps=list(assessment.next_steps),
        clauses=clauses,
        corrected=False,
        correction_reason=None,
    )
