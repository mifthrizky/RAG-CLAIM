"""Deterministic warranty and periodic service calculator."""

from __future__ import annotations

import calendar
from datetime import date

from app.schemas import (
    ComponentType,
    ComponentWarranty,
    LastServiceInput,
    ServiceState,
    WarrantyMap,
)

WARRANTY_RULES: dict[ComponentType, tuple[int, int]] = {
    "engine": (36, 36_000),
    "electrical": (24, 24_000),
    "frame": (12, 12_000),
    "battery": (6, 6_000),
}

SERVICE_INTERVAL_MONTHS = 4
SERVICE_INTERVAL_KM = 4_000


def add_months_clamped(base_date: date, months: int) -> date:
    """Add calendar months, clamping overflow days to the last day of the target month."""
    zero_based_month = (base_date.month - 1) + months
    target_year = base_date.year + zero_based_month // 12
    target_month = (zero_based_month % 12) + 1
    last_day = calendar.monthrange(target_year, target_month)[1]
    target_day = min(base_date.day, last_day)
    return date(target_year, target_month, target_day)


def calculate_warranty(
    purchase_date: date | None,
    odometer_km: int,
    today: date,
) -> WarrantyMap:
    """Calculate warranty state across all four components.

    Inclusive boundaries: exact expiry date or exact km limit is still ACTIVE.
    Edge case E1: when purchase_date is None, km > limit is EXPIRED, else UNKNOWN.
    """
    computed: dict[ComponentType, ComponentWarranty] = {}
    for component, (months, km_limit) in WARRANTY_RULES.items():
        if purchase_date is None:
            state = "EXPIRED" if odometer_km > km_limit else "UNKNOWN"
            computed[component] = ComponentWarranty(
                state=state,
                expires_on=None,
                km_limit=km_limit,
            )
            continue

        expires_on = add_months_clamped(purchase_date, months)
        is_expired = today > expires_on or odometer_km > km_limit
        computed[component] = ComponentWarranty(
            state="EXPIRED" if is_expired else "ACTIVE",
            expires_on=expires_on,
            km_limit=km_limit,
        )

    return WarrantyMap(**computed)


def calculate_service_state(
    purchase_date: date | None,
    odometer_km: int,
    last_service: LastServiceInput | None,
    today: date,
) -> ServiceState:
    """Calculate periodic service state (every 4 months or 4,000 km).

    Inclusive boundaries: exact due date or exact 4,000 km gap is still OK.
    Edge case E2: when both purchase_date and last_service are None,
    odometer_km > 4,000 is OVERDUE, else UNKNOWN.
    """
    if last_service is not None:
        due_date = add_months_clamped(last_service.date, SERVICE_INTERVAL_MONTHS)
        km_gap = odometer_km - last_service.km
        return (
            "OVERDUE"
            if today > due_date or km_gap > SERVICE_INTERVAL_KM
            else "OK"
        )

    if purchase_date is None:
        return "OVERDUE" if odometer_km > SERVICE_INTERVAL_KM else "UNKNOWN"

    due_date = add_months_clamped(purchase_date, SERVICE_INTERVAL_MONTHS)
    return (
        "OVERDUE"
        if today > due_date or odometer_km > SERVICE_INTERVAL_KM
        else "OK"
    )
