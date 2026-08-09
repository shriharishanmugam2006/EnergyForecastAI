from fastapi import APIRouter
from backend.models.schemas import BillPredictRequest, BillPredictResponse
from backend.services.bill_prediction_service import predict_bill, get_recent_bills

router = APIRouter(prefix="/api/bills", tags=["Bills & Predictions"])

@router.post("/predict", response_model=BillPredictResponse, summary="Predict Electricity Bill using Bi-LSTM and Tariff Slabs")
def predict_bill_endpoint(request: BillPredictRequest = None):
    req = request if request else BillPredictRequest()
    res = predict_bill(
        current_kwh=req.currentKwh,
        historical_kwh=req.historicalKwh,
        days_elapsed=req.daysElapsed or 15,
        total_days=req.totalDays or 30,
        previous_bill=req.previousBill,
        date_str=req.dateStr
    )
    return BillPredictResponse(**res)

@router.get("", summary="Get Billing Statements & Historical Bills")
def get_bills_endpoint():
    recent = get_recent_bills()
    # Also calculate current prediction for active billing cycle
    prediction = predict_bill()
    return {
        "recentBills": recent,
        "activePrediction": prediction
    }
