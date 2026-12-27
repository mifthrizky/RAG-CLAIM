"""Deterministic bilingual safety keyword detector."""

from __future__ import annotations

import re

from app.schemas import SafetyWarningCode

_BRAKE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\brem\s+(?:blong|los|loss|macet|jebol|tidak\s+pakem|ngempos|gagal)\b"),
    re.compile(r"\b(?:tuas|pedal)\s+rem\s+(?:ngempos|kosong|dalam|tidak\s+fungsi)\b"),
    re.compile(r"\bbrakes?\s+(?:not\s+working|fail(?:ed|ing|ure)?|loss|lost|locked|unresponsive)\b"),
    re.compile(r"\bbrake\s+failure\b"),
    re.compile(r"\bno\s+brakes?\b"),
)

_FUEL_LEAK_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(?:bensin|bbm|tangki|selang\s+bensin|bahan\s+bakar)\s+(?:bocor|rembes|menetes|tumpah)\b"),
    re.compile(r"\bbocor\s+(?:bensin|bbm|bahan\s+bakar|tangki)\b"),
    re.compile(r"\bbau\s+bensin\s+(?:menyengat|kuat|tajam)\b"),
    re.compile(r"\b(?:fuel|gasoline|petrol|gas)\s+(?:leak(?:ing|s)?|smell|drip(?:ping)?)\b"),
    re.compile(r"\bleaking\s+(?:fuel|gasoline|petrol|gas)\b"),
)

_ELECTRICAL_BURN_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bkabel\s+(?:terbakar|kebakar|meleleh|gosong|hangus|berasap|korslet)\b"),
    re.compile(r"\bbau\s+(?:hangus|gosong|kabel\s+terbakar)\b"),
    re.compile(r"\b(?:asap|percikan)\s+(?:dari\s+)?(?:kabel|kelistrikan|aki)\b"),
    re.compile(r"\bkorslet(?:ing)?\b"),
    re.compile(r"\b(?:electrical\s+burn|wire\s+melting|melting\s+wire|wiring\s+smoke)\b"),
    re.compile(r"\b(?:short\s+circuit|burning\s+smell|burnt?\s+wire|burnt?\s+wiring|smoke\s+from\s+(?:wiring|wires|battery))\b"),
)


def detect_safety_warnings(complaint: str) -> list[SafetyWarningCode]:
    """Detect safety-critical hazards in Indonesian or English complaint text."""
    normalized = " ".join(complaint.lower().split())
    warnings: list[SafetyWarningCode] = []

    if any(p.search(normalized) for p in _BRAKE_PATTERNS):
        warnings.append("BRAKE")

    if any(p.search(normalized) for p in _FUEL_LEAK_PATTERNS):
        warnings.append("FUEL_LEAK")

    if any(p.search(normalized) for p in _ELECTRICAL_BURN_PATTERNS):
        warnings.append("ELECTRICAL_BURN")

    return warnings
