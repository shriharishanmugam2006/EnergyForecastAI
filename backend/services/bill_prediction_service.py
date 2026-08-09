from datetime import datetime
from typing import Dict, Any, List, Optional
from backend.ml.model_loader import ModelLoader
from backend.services.tariff_service import calculate_cost_for_kwh, get_tariff_config

model_loader = ModelLoader()

HISTORICAL_BILL_RECORDS = [
    {"month": "February 2026", "unitsKwh": 240, "amount": 2064.0},
    {"month": "March 2026", "unitsKwh": 255, "amount": 2193.0},
    {"month": "April 2026", "unitsKwh": 280, "amount": 2408.0},
    {"month": "May 2026", "unitsKwh": 310, "amount": 2666.0},
    {"month": "June 2026", "unitsKwh": 290, "amount": 2494.0},
    {"month": "July 2026", "unitsKwh": 265, "amount": 2279.0}
]

def predict_bill(
    current_kwh: Optional[float] = None,
    historical_kwh: Optional[List[float]] = None,
    days_elapsed: int = 15,
    total_days: int = 30,
    previous_bill: Optional[float] = None,
    date_str: Optional[str] = None
) -> Dict[str, Any]:
    if not historical_kwh or len(historical_kwh) == 0:
        historical_kwh = [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4]

    if not date_str:
        date_str = datetime.now().strftime("%Y-%m-%d")

    # 1. Get Bi-LSTM 1-day & sequence forecast
    predictions = model_loader.predict_sequence(date_str, historical_kwh, 30)
    avg_predicted_daily_kwh = sum(p["predicted_kwh"] for p in predictions) / max(1, len(predictions))

    # 2. Derive Current Consumption MTD
    daily_avg_hist = sum(historical_kwh) / len(historical_kwh)
    current_daily = current_kwh if (current_kwh is not None and current_kwh > 0) else daily_avg_hist
    
    current_consumption = round(current_daily * days_elapsed, 1)

    # 3. Derive Predicted Total Consumption for 30-day billing cycle
    remaining_days = max(0, total_days - days_elapsed)
    predicted_remaining_kwh = sum(p["predicted_kwh"] for p in predictions[:remaining_days]) if remaining_days > 0 else 0.0
    
    predicted_consumption = round(current_consumption + predicted_remaining_kwh, 1)

    # 4. Calculate Costs using Tariff Service
    tariff_cfg = get_tariff_config()
    currency = tariff_cfg.get("currency", "INR")

    predicted_bill = calculate_cost_for_kwh(predicted_consumption, include_fixed_charge=True)
    
    # 5. Determine Previous Bill
    if previous_bill is None or previous_bill < 0:
        if HISTORICAL_BILL_RECORDS:
            prev_rec = HISTORICAL_BILL_RECORDS[-1]
            previous_bill = float(prev_rec["amount"])
        else:
            previous_bill = 0.0

    # 6. Calculate Bill Change Percentage
    if previous_bill > 0:
        bill_change_pct = round(((predicted_bill - previous_bill) / previous_bill) * 100.0, 1)
    else:
        bill_change_pct = 0.0

    daily_cost = round(predicted_bill / float(total_days), 2)
    monthly_cost = round(predicted_bill, 2)

    return {
        "currentConsumption": current_consumption,
        "predictedConsumption": predicted_consumption,
        "predictedBill": predicted_bill,
        "previousBill": previous_bill,
        "billChangePercentage": bill_change_pct,
        "dailyCost": daily_cost,
        "monthlyCost": monthly_cost,
        "currency": currency
    }

def get_recent_bills() -> List[Dict[str, Any]]:
    return [
        {
            "id": f"bill_0{i+1}",
            "month": b["month"],
            "unitsKwh": b["unitsKwh"],
            "amount": b["amount"],
            "status": "Paid" if i < len(HISTORICAL_BILL_RECORDS) - 1 else "Current"
        }
        for i, b in enumerate(HISTORICAL_BILL_RECORDS)
    ]
