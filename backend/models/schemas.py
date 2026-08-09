from pydantic import BaseModel, Field
from typing import List, Dict, Optional

class MLFeaturePayload(BaseModel):
    dateStr: str = Field(..., description="Date string in YYYY-MM-DD format")
    timeStr: Optional[str] = "00:00:00"
    historicalKwh: List[float] = Field(default_factory=lambda: [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4])
    voltageVolts: Optional[float] = 230.0
    currentAmperes: Optional[float] = 15.2
    powerFactor: Optional[float] = 0.96
    applianceLoadsKwh: Optional[Dict[str, float]] = Field(default_factory=dict)
    temperatureCelsius: Optional[float] = 32.0
    previousDayKwh: Optional[float] = 8.8
    peakHourRatio: Optional[float] = 0.35

class ForecastRequest(BaseModel):
    days: Optional[int] = Field(default=None, description="Forecast horizon in days (1, 7, 30)")
    horizonDays: Optional[int] = Field(default=1, ge=1, le=30, description="Forecast horizon in days (1, 7, 30)")
    historicalData: Optional[List[float]] = None
    payload: Optional[MLFeaturePayload] = None

class DayForecastItem(BaseModel):
    date: str
    predictedConsumption: float
    predictedCost: float

class SingleDayForecast(BaseModel):
    forecastDate: str
    formattedDate: str
    predictedConsumption: float
    predictedCost: float
    confidence: float
    peakPeriod: str
    trendPercent: float

class ForecastSummary(BaseModel):
    totalPredictedKwh: float
    totalPredictedCost: float
    avgConfidence: float
    peakHourRange: str

class ForecastResponse(BaseModel):
    predictedConsumption: float
    predictedCost: float
    totalPredictedConsumption: float
    totalPredictedCost: float
    confidence: float
    peakPeriod: str
    forecastDate: str
    isRealML: bool = True
    modelName: str = "Bi-LSTM Deep Neural Model v2.4"
    modelType: str = "lstm"
    horizonDays: int = 1
    generatedAt: str
    forecast: List[DayForecastItem]
    summary: ForecastSummary
    forecasts: List[SingleDayForecast]
    noticeMessage: Optional[str] = None

class AnomalyRequest(BaseModel):
    currentKwh: float = Field(..., description="Current hourly/daily kWh usage")
    historicalKwh: List[float] = Field(default_factory=lambda: [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4])
    thresholdMultiplier: Optional[float] = 1.3
    applianceLoads: Optional[Dict[str, float]] = None

class AnomalyResponse(BaseModel):
    isAnomaly: bool
    severity: str  # "normal", "low", "medium", "high", "critical"
    currentKwh: float
    expectedBaselineKwh: float
    deviationPercentage: float
    normalExpectedRange: str
    message: str
    recommendedAction: str

class ApplianceItem(BaseModel):
    id: str
    name: str
    category: str
    loadWatts: int
    dailyHours: float
    dailyUsage: float
    dailyKwh: float
    monthlyUsage: float
    monthlyKwh: float
    monthlyCost: float
    estimatedMonthlyCost: float
    usagePercentage: float
    status: str
    iconName: str
    efficiencyRating: int

class ApplianceAnalysisResponse(BaseModel):
    appliances: List[ApplianceItem]
    totalDailyKwh: float
    totalMonthlyKwh: float
    totalMonthlyCost: float
    topConsumers: List[Dict[str, Any]]

class RecommendationItem(BaseModel):
    id: str
    title: str
    message: str
    priority: str  # LOW, MEDIUM, HIGH
    category: str
    estimatedSavingKwh: float
    estimatedSavingCost: float
    estimatedMonthlySaving: float
    actionText: str
    applied: bool = False

class RecommendationsResponse(BaseModel):
    recommendations: List[RecommendationItem]
    totalPotentialMonthlySavingsCost: float

class RecommendationRequest(BaseModel):
    currentKwh: Optional[float] = 8.4

class InsightsRequest(BaseModel):
    currentKwh: Optional[float] = 8.4
    historicalKwh: Optional[List[float]] = None

class SystemAlertItem(BaseModel):
    id: str
    type: str
    title: str
    description: str
    severity: str
    timestamp: str
    read: bool = False
    actionPage: Optional[str] = None

class BillPredictRequest(BaseModel):
    currentKwh: Optional[float] = None
    historicalKwh: Optional[List[float]] = None
    daysElapsed: Optional[int] = 15
    totalDays: Optional[int] = 30
    previousBill: Optional[float] = None
    dateStr: Optional[str] = None

class BillPredictResponse(BaseModel):
    currentConsumption: float
    predictedConsumption: float
    predictedBill: float
    previousBill: float
    billChangePercentage: float
    dailyCost: float
    monthlyCost: float
    currency: str = "INR"

class BudgetResponse(BaseModel):
    monthlyBudget: float
    currentSpend: float
    predictedSpend: float
    remainingBudget: float
    budgetUsagePercentage: float
    predictedUsagePercentage: float
    status: str  # SAFE, WARNING, EXCEEDED
    message: str

class BudgetUpdateRequest(BaseModel):
    monthlyBudget: float = Field(..., gt=0, description="Monthly budget limit in INR")

class TariffConfigResponse(BaseModel):
    baseRate: float
    currency: str = "INR"
    slabEnabled: bool = True
    slabs: List[Dict[str, Any]]
    peakRateMultiplier: float
    offPeakRateMultiplier: float
    peakHourRange: str
    fixedMonthlyCharge: float

class TariffUpdateRequest(BaseModel):
    baseRate: Optional[float] = None
    currency: Optional[str] = None
    slabEnabled: Optional[bool] = None
    slabs: Optional[List[Dict[str, Any]]] = None
    peakRateMultiplier: Optional[float] = None
    offPeakRateMultiplier: Optional[float] = None
    fixedMonthlyCharge: Optional[float] = None

class PotentialSavingsResponse(BaseModel):
    potentialSavingKwh: float
    potentialSavingCost: float

