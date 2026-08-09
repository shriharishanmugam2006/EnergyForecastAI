from fastapi import APIRouter
from backend.models.schemas import AnomalyRequest, AnomalyResponse
from backend.services.anomaly_service import detect_anomaly

router = APIRouter(prefix="/api/anomaly", tags=["Anomaly Detection"])

@router.post("", response_model=AnomalyResponse, summary="Detect Energy Spikes & Anomaly Deviations")
def detect_anomaly_endpoint(request: AnomalyRequest):
    return detect_anomaly(request)
