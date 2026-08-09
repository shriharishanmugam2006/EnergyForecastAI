from typing import Dict, Any, Optional
from backend.services.bill_prediction_service import predict_bill
from backend.services.tariff_service import calculate_cost_for_kwh

DEFAULT_MONTHLY_BUDGET = 3000.0
_user_monthly_budget: float = DEFAULT_MONTHLY_BUDGET

def get_monthly_budget() -> float:
    return _user_monthly_budget

def set_monthly_budget(new_budget: float) -> float:
    global _user_monthly_budget
    if new_budget > 0:
        _user_monthly_budget = round(new_budget, 2)
    return _user_monthly_budget

def get_budget_summary(current_kwh: Optional[float] = None) -> Dict[str, Any]:
    pred_data = predict_bill(current_kwh=current_kwh)

    current_spend = calculate_cost_for_kwh(pred_data["currentConsumption"], include_fixed_charge=True)
    predicted_spend = pred_data["predictedBill"]
    monthly_budget = _user_monthly_budget

    remaining_budget = max(0.0, round(monthly_budget - current_spend, 2))
    budget_usage_pct = round((current_spend / monthly_budget) * 100.0, 1) if monthly_budget > 0 else 0.0
    predicted_usage_pct = round((predicted_spend / monthly_budget) * 100.0, 1) if monthly_budget > 0 else 0.0

    # Determine status & message based on explicit threshold calculations
    if current_spend >= monthly_budget:
        status = "EXCEEDED"
        message = f"Budget Exceeded! Current spend of ₹{current_spend} has passed your ₹{monthly_budget} monthly limit."
    elif predicted_spend > monthly_budget * 1.15:
        status = "EXCEEDED"
        over_pct = round(((predicted_spend - monthly_budget) / monthly_budget) * 100.0, 1)
        message = f"Your predicted bill of ₹{predicted_spend} is likely to exceed your monthly budget of ₹{monthly_budget} by {over_pct}%."
    elif predicted_spend > monthly_budget or budget_usage_pct >= 75.0:
        status = "WARNING"
        if predicted_spend > monthly_budget:
            message = f"Warning: Bi-LSTM forecast predicts end-of-month spend of ₹{predicted_spend}, exceeding your ₹{monthly_budget} budget target."
        else:
            message = f"Warning: You have used {budget_usage_pct}% of your ₹{monthly_budget} budget with days remaining."
    else:
        status = "SAFE"
        message = f"Your predicted bill of ₹{predicted_spend} is within your monthly budget of ₹{monthly_budget}."

    return {
        "monthlyBudget": monthly_budget,
        "currentSpend": current_spend,
        "predictedSpend": predicted_spend,
        "remainingBudget": remaining_budget,
        "budgetUsagePercentage": budget_usage_pct,
        "predictedUsagePercentage": predicted_usage_pct,
        "status": status,
        "message": message
    }
