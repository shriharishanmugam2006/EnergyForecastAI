from fastapi import APIRouter
from backend.services.alerts_service import get_system_alerts

router = APIRouter(prefix="/api/alerts", tags=["System Alerts & Notifications"])

@router.get("", summary="Get System Energy Alerts")
def get_alerts_endpoint(currentKwh: float = 8.4, forecastKwh: float = 8.8):
    return {
        "alerts": get_system_alerts(currentKwh, forecastKwh)
    }
