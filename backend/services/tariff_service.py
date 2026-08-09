import os
from typing import List, Dict, Any, Optional

# Default Tariff Config
DEFAULT_TARIFF_CONFIG: Dict[str, Any] = {
    "baseRate": float(os.getenv("ELECTRICITY_TARIFF_PER_KWH", "8.60")),
    "currency": "INR",
    "slabEnabled": True,
    "slabs": [
        {"from": 0, "to": 100, "rate": 5.50},
        {"from": 101, "to": 300, "rate": 7.50},
        {"from": 301, "to": 500, "rate": 9.50},
        {"from": 501, "to": 99999, "rate": 11.00}
    ],
    "peakRateMultiplier": 1.25,
    "offPeakRateMultiplier": 0.90,
    "peakHourRange": "18:00 - 21:00",
    "fixedMonthlyCharge": 120.0
}

_current_tariff: Dict[str, Any] = dict(DEFAULT_TARIFF_CONFIG)

def get_tariff_config() -> Dict[str, Any]:
    return _current_tariff

def update_tariff_config(new_config: Dict[str, Any]) -> Dict[str, Any]:
    global _current_tariff
    for k, v in new_config.items():
        if v is not None:
            _current_tariff[k] = v
    return _current_tariff

def calculate_cost_for_kwh(
    kwh: float,
    is_peak: bool = False,
    is_off_peak: bool = False,
    include_fixed_charge: bool = False
) -> float:
    if kwh <= 0:
        return _current_tariff["fixedMonthlyCharge"] if include_fixed_charge else 0.0

    total_cost = 0.0
    slab_enabled = _current_tariff.get("slabEnabled", True)
    slabs = _current_tariff.get("slabs", [])

    if slab_enabled and slabs:
        remaining_kwh = kwh
        for slab in slabs:
            s_from = slab["from"]
            s_to = slab["to"]
            s_rate = slab["rate"]

            slab_capacity = s_to - s_from + (1 if s_from > 0 else 0)
            if remaining_kwh <= 0:
                break

            kwh_in_slab = min(remaining_kwh, slab_capacity)
            total_cost += kwh_in_slab * s_rate
            remaining_kwh -= kwh_in_slab
    else:
        base_rate = _current_tariff.get("baseRate", 8.60)
        total_cost = kwh * base_rate

    if is_peak:
        total_cost *= _current_tariff.get("peakRateMultiplier", 1.25)
    elif is_off_peak:
        total_cost *= _current_tariff.get("offPeakRateMultiplier", 0.90)

    if include_fixed_charge:
        total_cost += _current_tariff.get("fixedMonthlyCharge", 120.0)

    return round(total_cost, 2)
