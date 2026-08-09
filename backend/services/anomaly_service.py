import math
from typing import List
from backend.models.schemas import AnomalyRequest, AnomalyResponse

def detect_anomaly(request: AnomalyRequest) -> AnomalyResponse:
    current = request.currentKwh
    history = request.historicalKwh if request.historicalKwh else [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4]
    multiplier = request.thresholdMultiplier or 1.3

    # Calculate baseline rolling statistics
    n = len(history)
    mean = sum(history) / n if n > 0 else 8.4
    
    variance = sum((x - mean) ** 2 for x in history) / n if n > 0 else 0.5
    std_dev = math.sqrt(variance) if variance > 0 else 0.5

    threshold = mean * multiplier
    is_anomaly = current > threshold
    deviation_pct = round(((current - mean) / mean) * 100, 1)

    min_normal = round(max(0.0, mean - 1.5 * std_dev), 1)
    max_normal = round(mean + 1.5 * std_dev, 1)
    normal_range_str = f"{min_normal} kWh – {max_normal} kWh"

    if current > mean * 1.6:
        severity = "critical"
        message = f"CRITICAL SPIKE DETECTED: Current load of {current} kWh is {deviation_pct}% above baseline!"
        action = "Check for unexpected high-wattage appliance activity (e.g., HVAC failure or water heater left running)."
    elif current > mean * 1.3:
        severity = "high"
        message = f"HIGH USAGE DETECTED: Consumption exceeds normal threshold by {deviation_pct}%."
        action = "Inspect air conditioner thermostat settings and consider switching to Eco Mode."
    elif current > mean * 1.15:
        severity = "medium"
        message = f"Moderate elevation in energy consumption detected (+{deviation_pct}%)."
        action = "Verify non-essential lighting and standby devices."
    else:
        severity = "normal"
        message = "Energy consumption is within expected optimal parameters."
        action = "Maintain current efficient energy habits."

    return AnomalyResponse(
        isAnomaly=is_anomaly,
        severity=severity,
        currentKwh=current,
        expectedBaselineKwh=round(mean, 2),
        deviationPercentage=deviation_pct,
        normalExpectedRange=normal_range_str,
        message=message,
        recommendedAction=action
    )
