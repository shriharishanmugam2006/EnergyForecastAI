from fastapi import APIRouter
from backend.models.schemas import PotentialSavingsResponse
from backend.services.savings_service import calculate_potential_savings

router = APIRouter(prefix="/api/savings", tags=["Potential Energy Savings"])

@router.get("", response_model=PotentialSavingsResponse, summary="Get Calculated Potential Energy & Cost Savings")
def get_savings_endpoint(currentKwh: float = 8.4):
    res = calculate_potential_savings(current_kwh=currentKwh)
    return PotentialSavingsResponse(**res)
