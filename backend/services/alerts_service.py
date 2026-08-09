from typing import List, Dict, Any
from backend.services.anomaly_service import detect_anomaly
from backend.models.schemas import AnomalyRequest
from backend.services.bill_prediction_service import predict_bill
from backend.services.budget_service import get_budget_summary

def get_system_alerts(current_kwh: float = 8.4, forecast_kwh: float = 8.8) -> List[Dict[str, Any]]:
    alerts: List[Dict[str, Any]] = []
    seen_ids = set()

    # 1. Budget Exceeded or Warning Alerts
    budget_data = get_budget_summary(current_kwh)
    pred_data = predict_bill(current_kwh)

    predicted_bill = pred_data["predictedBill"]
    monthly_budget = budget_data["monthlyBudget"]
    budget_usage_pct = budget_data["budgetUsagePercentage"]
    bill_change_pct = pred_data["billChangePercentage"]

    if budget_data["status"] == "EXCEEDED":
        aid = "alert_budget_exceeded"
        if aid not in seen_ids:
            seen_ids.add(aid)
            alerts.append({
                "id": aid,
                "type": "budget_exceeded",
                "title": "Monthly Budget Limit Exceeded Risk",
                "description": f"Predicted bill (₹{predicted_bill}) exceeds your monthly budget of ₹{monthly_budget}. Take energy reduction actions immediately.",
                "severity": "critical",
                "timestamp": "Just now",
                "read": False,
                "actionPage": "BUDGET"
            })
    elif budget_usage_pct >= 75.0 or budget_data["status"] == "WARNING":
        aid = "alert_budget_warning"
        if aid not in seen_ids:
            seen_ids.add(aid)
            alerts.append({
                "id": aid,
                "type": "budget_warning",
                "title": "Budget Usage Threshold Warning (75%)",
                "description": f"You have used {budget_usage_pct}% of your ₹{monthly_budget} budget with days remaining in cycle.",
                "severity": "warning",
                "timestamp": "15 mins ago",
                "read": False,
                "actionPage": "BUDGET"
            })

    # 2. Predicted Bill Increase Alert
    if bill_change_pct >= 15.0:
        aid = "alert_bill_increase"
        if aid not in seen_ids:
            seen_ids.add(aid)
            alerts.append({
                "id": aid,
                "type": "bill_increase",
                "title": f"Predicted Bill Increased by +{bill_change_pct}%",
                "description": f"Bi-LSTM forecast projects month-end bill of ₹{predicted_bill}, which is +{bill_change_pct}% higher than previous cycle (₹{pred_data['previousBill']}).",
                "severity": "warning",
                "timestamp": "30 mins ago",
                "read": False,
                "actionPage": "BUDGET"
            })

    # 3. Real-Time Anomaly Check
    anom_res = detect_anomaly(AnomalyRequest(currentKwh=current_kwh, historicalKwh=[8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4]))
    if anom_res.isAnomaly or current_kwh > 9.0:
        aid = "alert_anom_01"
        if aid not in seen_ids:
            seen_ids.add(aid)
            alerts.append({
                "id": aid,
                "type": "unusual_usage",
                "title": "Real-Time Load Deviation Detected",
                "description": anom_res.message,
                "severity": "critical" if anom_res.severity in ["critical", "high"] else "warning",
                "timestamp": "Just now",
                "read": False,
                "actionPage": "AI_INSIGHTS"
            })

    # 4. Forecast High Usage Alert
    if forecast_kwh > 8.5:
        aid = "alert_fc_01"
        if aid not in seen_ids:
            seen_ids.add(aid)
            alerts.append({
                "id": aid,
                "type": "forecast_high",
                "title": "Bi-LSTM Predicts High Demand Spike Tomorrow",
                "description": f"Target usage projected to reach {forecast_kwh} kWh tomorrow. Consider pre-cooling rooms during off-peak hours.",
                "severity": "warning",
                "timestamp": "1 hour ago",
                "read": False,
                "actionPage": "FORECAST"
            })

    # 5. Peak Period Warning
    aid = "alert_peak_01"
    if aid not in seen_ids:
        seen_ids.add(aid)
        alerts.append({
            "id": aid,
            "type": "high_usage",
            "title": "Upcoming Peak Period Warning (06:00 PM – 09:00 PM)",
            "description": "Grid electricity rates & household load peak during evening hours. Shift water heating and heavy loads.",
            "severity": "info",
            "timestamp": "2 hours ago",
            "read": True,
            "actionPage": "APPLIANCES"
        })

    return alerts
