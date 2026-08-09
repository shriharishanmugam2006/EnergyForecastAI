from typing import Dict, Any, List, Optional
from backend.services.appliance_service import get_appliance_analysis
from backend.services.bill_prediction_service import predict_bill
from backend.services.budget_service import get_budget_summary
from backend.services.savings_service import calculate_potential_savings
from backend.services.tariff_service import get_tariff_config

def generate_insights(
    current_kwh: float = 8.4,
    historical_kwh: Optional[List[float]] = None,
    forecast_summary: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    if not historical_kwh:
        historical_kwh = [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4]

    hist_avg = sum(historical_kwh) / len(historical_kwh) if historical_kwh else 8.4
    diff_pct = round(((current_kwh - hist_avg) / hist_avg) * 100.0, 1) if hist_avg > 0 else 0.0

    app_data = get_appliance_analysis()
    top_app = app_data["topConsumers"][0] if app_data["topConsumers"] else None

    # Get actual calculated bill prediction, budget status, and potential savings
    pred_data = predict_bill(current_kwh=current_kwh, historical_kwh=historical_kwh)
    budget_data = get_budget_summary(current_kwh=current_kwh)
    savings_data = calculate_potential_savings(current_kwh=current_kwh)
    tariff_cfg = get_tariff_config()

    predicted_bill = pred_data["predictedBill"]
    bill_change_pct = pred_data["billChangePercentage"]
    prev_bill = pred_data["previousBill"]
    monthly_budget = budget_data["monthlyBudget"]
    budget_status = budget_data["status"]

    insights_list = []

    # 1. Historical & Current Usage Status
    if diff_pct > 10.0:
        usage_status = f"High Load (+{diff_pct}% above baseline)"
        usage_detail = f"Your current consumption of {current_kwh} kWh is {diff_pct}% higher than your recent 7-day average ({round(hist_avg, 1)} kWh)."
    elif diff_pct < -10.0:
        usage_status = f"Efficient Load ({diff_pct}% below baseline)"
        usage_detail = f"Your current consumption of {current_kwh} kWh is {abs(diff_pct)}% lower than your 7-day average ({round(hist_avg, 1)} kWh). Great energy conservation!"
    else:
        usage_status = "Optimal Load (On Baseline)"
        usage_detail = f"Your current usage of {current_kwh} kWh closely matches your historical baseline average ({round(hist_avg, 1)} kWh)."

    insights_list.append({
        "type": "usage_status",
        "title": "Current Usage Status",
        "summary": usage_status,
        "detail": usage_detail,
        "severity": "high" if diff_pct > 15 else "normal"
    })

    # 2. Predicted Bill & Change
    if bill_change_pct > 0:
        bill_change_text = f"+{bill_change_pct}% higher than previous cycle (₹{prev_bill})"
    elif bill_change_pct < 0:
        bill_change_text = f"{bill_change_pct}% lower than previous cycle (₹{prev_bill})"
    else:
        bill_change_text = f"Equal to previous cycle (₹{prev_bill})"

    insights_list.append({
        "type": "predicted_bill",
        "title": "Bill Prediction Trajectory",
        "summary": f"Predicted Bill: ₹{predicted_bill}",
        "detail": f"Bi-LSTM models project your month-end electricity bill to reach ₹{predicted_bill} ({bill_change_text}).",
        "severity": "high" if bill_change_pct > 10 else "normal"
    })

    # 3. Smart Budget Risk
    if budget_status == "EXCEEDED":
        budget_detail = f"CRITICAL: Projected spend of ₹{predicted_bill} exceeds your ₹{monthly_budget} budget limit. Immediate reduction recommended."
        budget_sev = "high"
    elif budget_status == "WARNING":
        budget_detail = f"WARNING: Spent/projected usage approaching your ₹{monthly_budget} monthly target ({budget_data['budgetUsagePercentage']}% spent).",
        budget_sev = "medium"
    else:
        budget_detail = f"SAFE: Predicted spend of ₹{predicted_bill} is safely within your ₹{monthly_budget} budget."
        budget_sev = "normal"

    insights_list.append({
        "type": "budget_risk",
        "title": "Smart Budget Assessment",
        "summary": f"Status: {budget_status}",
        "detail": budget_detail if isinstance(budget_detail, str) else budget_detail[0],
        "severity": budget_sev
    })

    # 4. Appliance Contribution
    if top_app:
        app_insight = f"Your {top_app['name']} is your largest energy draw, consuming {top_app['dailyUsageKwh']} kWh/day ({top_app['usagePercentage']}% of total house load) costing ~₹{top_app['estimatedMonthlyCost']}/month."
        insights_list.append({
            "type": "appliance",
            "title": "High-Cost Appliance Contribution",
            "summary": f"{top_app['name']} ({top_app['usagePercentage']}%)",
            "detail": app_insight,
            "severity": "high" if top_app['usagePercentage'] > 35 else "medium"
        })

    # 5. Potential Savings
    if savings_data["potentialSavingCost"] > 0:
        insights_list.append({
            "type": "savings",
            "title": "Calculated Potential Savings",
            "summary": f"Save ~₹{savings_data['potentialSavingCost']}/month",
            "detail": f"Implementing recommended thermostat and scheduling adjustments can reduce consumption by {savings_data['potentialSavingKwh']} kWh (~₹{savings_data['potentialSavingCost']}/month).",
            "severity": "info"
        })

    # 6. Peak-Period Tariff Impact
    peak_range = tariff_cfg.get("peakHourRange", "18:00 - 21:00")
    peak_multiplier = tariff_cfg.get("peakRateMultiplier", 1.25)
    peak_pct = int((peak_multiplier - 1.0) * 100)
    insights_list.append({
        "type": "peak_tariff",
        "title": "Peak-Period Cost Impact",
        "summary": f"Peak Window: {peak_range} (+{peak_pct}%)",
        "detail": f"Electricity during {peak_range} carries a {peak_pct}% peak multiplier. Shifting laundry and water heating outside this window saves peak tariff surcharges.",
        "severity": "info"
    })

    return {
        "currentKwh": current_kwh,
        "historicalAvgKwh": round(hist_avg, 2),
        "diffPercentage": diff_pct,
        "usageStatus": usage_status,
        "topAppliance": top_app,
        "estimatedMonthlyCost": predicted_bill,
        "predictedBill": predicted_bill,
        "budgetStatus": budget_status,
        "potentialSavingCost": savings_data["potentialSavingCost"],
        "insights": insights_list
    }
