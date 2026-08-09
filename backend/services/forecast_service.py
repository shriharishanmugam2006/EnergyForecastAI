from datetime import datetime, timedelta
from fastapi import HTTPException

try:
    from backend.models.schemas import (
        ForecastRequest,
        ForecastResponse,
        SingleDayForecast,
        DayForecastItem,
        ForecastSummary
    )
    from backend.ml.model_loader import ModelLoader
except ImportError:
    from models.schemas import (
        ForecastRequest,
        ForecastResponse,
        SingleDayForecast,
        DayForecastItem,
        ForecastSummary
    )
    from ml.model_loader import ModelLoader

model_loader = ModelLoader()

def get_forecast(request: ForecastRequest) -> ForecastResponse:
    # Resolve horizon_days from days or horizonDays
    horizon_days = request.days if request.days is not None else (request.horizonDays or 1)

    # Validate days in allowed set [1, 7, 30] or 1 <= horizon_days <= 30
    if horizon_days not in [1, 7, 30]:
        if horizon_days <= 0 or horizon_days > 30:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid forecast horizon '{horizon_days}'. Supported values are 1, 7, or 30 days."
            )
        # Standardize to nearest allowed horizon if between bounds
        horizon_days = 7 if horizon_days > 1 and horizon_days <= 14 else (30 if horizon_days > 14 else 1)

    payload = request.payload
    date_str = payload.dateStr if payload and payload.dateStr else datetime.now().strftime("%Y-%m-%d")

    # Resolve historical data
    if request.historicalData and len(request.historicalData) > 0:
        historical_kwh = request.historicalData
    elif payload and payload.historicalKwh and len(payload.historicalKwh) > 0:
        historical_kwh = payload.historicalKwh
    else:
        historical_kwh = [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4]

    predictions = model_loader.predict_sequence(date_str, historical_kwh, horizon_days)
    
    base_date = datetime.strptime(date_str, "%Y-%m-%d") if "-" in date_str else datetime.now()
    forecasts = []
    simple_forecast = []
    total_kwh = 0.0
    total_cost = 0.0
    total_conf = 0.0

    for pred in predictions:
        offset = pred["day_offset"]
        target_date = base_date + timedelta(days=offset)
        target_date_str = target_date.strftime("%Y-%m-%d")
        formatted_date = target_date.strftime("%A, %b %d")

        kwh = pred["predicted_kwh"]
        cost = pred["predicted_cost"]
        conf = pred["confidence"]

        total_kwh += kwh
        total_cost += cost
        total_conf += conf

        forecasts.append(
            SingleDayForecast(
                forecastDate=target_date_str,
                formattedDate=formatted_date,
                predictedConsumption=kwh,
                predictedCost=cost,
                confidence=conf,
                peakPeriod=pred["peak_period"],
                trendPercent=pred["trend_percent"]
            )
        )

        simple_forecast.append(
            DayForecastItem(
                date=target_date_str,
                predictedConsumption=kwh,
                predictedCost=cost
            )
        )

    avg_conf = round(total_conf / max(1, len(predictions)), 1)
    first_forecast = forecasts[0]
    total_kwh_round = round(total_kwh, 2)
    total_cost_round = round(total_cost, 2)

    return ForecastResponse(
        predictedConsumption=first_forecast.predictedConsumption,
        predictedCost=first_forecast.predictedCost,
        totalPredictedConsumption=total_kwh_round,
        totalPredictedCost=total_cost_round,
        confidence=first_forecast.confidence,
        peakPeriod=first_forecast.peakPeriod,
        forecastDate=first_forecast.forecastDate,
        isRealML=model_loader.is_loaded,
        modelName="Bi-LSTM Deep Neural Engine v2.4" if model_loader.is_loaded else "Deterministic Baseline Engine",
        modelType="lstm",
        horizonDays=horizon_days,
        generatedAt=datetime.utcnow().isoformat() + "Z",
        forecast=simple_forecast,
        summary=ForecastSummary(
            totalPredictedKwh=total_kwh_round,
            totalPredictedCost=total_cost_round,
            avgConfidence=avg_conf,
            peakHourRange=first_forecast.peakPeriod
        ),
        forecasts=forecasts
    )
