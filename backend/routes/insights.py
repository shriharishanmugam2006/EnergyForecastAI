from fastapi import APIRouter
from backend.models.schemas import InsightsRequest
from backend.services.insights_service import generate_insights

router = APIRouter(prefix="/api/insights", tags=["AI Energy Insights"])

@router.get("", summary="Get Energy Insights")
def get_insights_endpoint(currentKwh: float = 8.4):
    return generate_insights(currentKwh)

@router.post("", summary="Post Energy Insights with Custom Context")
def post_insights_endpoint(request: InsightsRequest = None):
    current_kwh = request.currentKwh if request and request.currentKwh else 8.4
    historical_kwh = request.historicalKwh if request and request.historicalKwh else None
    return generate_insights(current_kwh, historical_kwh)
