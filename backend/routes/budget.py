from fastapi import APIRouter
from backend.models.schemas import BudgetResponse, BudgetUpdateRequest
from backend.services.budget_service import get_budget_summary, set_monthly_budget

router = APIRouter(prefix="/api/budget", tags=["Smart Budget"])

@router.get("", response_model=BudgetResponse, summary="Get Current Smart Budget Status & Predictions")
def get_budget_endpoint(currentKwh: float = 8.4):
    res = get_budget_summary(current_kwh=currentKwh)
    return BudgetResponse(**res)

@router.post("", response_model=BudgetResponse, summary="Configure Monthly Energy Budget")
def post_budget_endpoint(request: BudgetUpdateRequest):
    set_monthly_budget(request.monthlyBudget)
    res = get_budget_summary()
    return BudgetResponse(**res)
