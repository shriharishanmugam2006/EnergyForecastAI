from typing import Dict, Any
from backend.services.recommendations_service import generate_recommendations

def calculate_potential_savings(current_kwh: float = 8.4) -> Dict[str, Any]:
    recs_data = generate_recommendations(current_kwh)
    recs = recs_data.get("recommendations", [])

    total_saving_kwh = sum(r.get("estimatedSavingKwh", 0.0) for r in recs)
    total_saving_cost = sum(r.get("estimatedSavingCost", 0.0) for r in recs)

    return {
        "potentialSavingKwh": round(total_saving_kwh, 1),
        "potentialSavingCost": round(total_saving_cost, 2)
    }
