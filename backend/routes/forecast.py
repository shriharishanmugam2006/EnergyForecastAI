from fastapi import APIRouter, Query
from typing import Optional

try:
    from backend.models.schemas import ForecastRequest, ForecastResponse, MLFeaturePayload
    from backend.services.forecast_service import get_forecast
except ImportError:
    from models.schemas import ForecastRequest, ForecastResponse, MLFeaturePayload
    from services.forecast_service import get_forecast

router = APIRouter(prefix="/api/forecast", tags=["Forecasting"])

@router.post("", response_model=ForecastResponse, summary="Generate AI Energy Consumption Forecast (POST)")
def generate_forecast_endpoint(request: ForecastRequest):
    return get_forecast(request)

@router.get("", response_model=ForecastResponse, summary="Generate AI Energy Consumption Forecast (GET)")
def get_forecast_endpoint(
    days: Optional[int] = Query(None, description="Forecast horizon in days (1, 7, 30)"),
    horizonDays: Optional[int] = Query(1, description="Forecast horizon in days (1, 7, 30)"),
    dateStr: Optional[str] = Query(None, description="Target date in YYYY-MM-DD format")
):
    req = ForecastRequest(
        days=days,
        horizonDays=horizonDays,
        payload=MLFeaturePayload(dateStr=dateStr) if dateStr else None
    )
    return get_forecast(req)

