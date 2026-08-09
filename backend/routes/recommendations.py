from fastapi import APIRouter
from backend.models.schemas import RecommendationsResponse, RecommendationRequest
from backend.services.recommendations_service import generate_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["AI Recommendations"])

@router.get("", response_model=RecommendationsResponse, summary="Get Energy Saving Recommendations")
def get_recommendations_endpoint(currentKwh: float = 8.4):
    return generate_recommendations(currentKwh)

@router.post("", response_model=RecommendationsResponse, summary="Post Energy Saving Recommendations")
def post_recommendations_endpoint(request: RecommendationRequest = None):
    current_kwh = request.currentKwh if request and request.currentKwh else 8.4
    return generate_recommendations(current_kwh)
