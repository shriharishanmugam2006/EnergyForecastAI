import os
from typing import List, Dict, Any

TARIFF_PER_KWH = float(os.getenv("ELECTRICITY_TARIFF_PER_KWH", "8.60"))

RAW_APPLIANCES = [
    {
        "id": "app_ac",
        "name": "Air Conditioner (1.5 Ton Inverter)",
        "category": "HVAC",
        "loadWatts": 1500,
        "dailyHours": 6.5,
        "iconName": "Wind",
        "efficiencyRating": 82
    },
    {
        "id": "app_fridge",
        "name": "Refrigerator (350L Frost Free)",
        "category": "Kitchen",
        "loadWatts": 180,
        "dailyHours": 24.0,
        "iconName": "Refrigerator",
        "efficiencyRating": 94
    },
    {
        "id": "app_geyser",
        "name": "Water Heater / Geyser (15L)",
        "category": "Bathroom",
        "loadWatts": 2000,
        "dailyHours": 0.8,
        "iconName": "Flame",
        "efficiencyRating": 88
    },
    {
        "id": "app_lighting",
        "name": "LED Smart Lighting (12 Bulbs)",
        "category": "Lighting",
        "loadWatts": 120,
        "dailyHours": 5.0,
        "iconName": "Lightbulb",
        "efficiencyRating": 96
    },
    {
        "id": "app_tv",
        "name": "55\" 4K Smart OLED TV",
        "category": "Entertainment",
        "loadWatts": 150,
        "dailyHours": 4.0,
        "iconName": "Tv",
        "efficiencyRating": 90
    }
]

def get_appliance_analysis() -> Dict[str, Any]:
    appliances_data = []
    total_daily_kwh = 0.0

    # Calculate individual daily & monthly usages
    for item in RAW_APPLIANCES:
        daily_kwh = round((item["loadWatts"] * item["dailyHours"]) / 1000.0, 2)
        total_daily_kwh += daily_kwh

    total_daily_kwh = round(total_daily_kwh, 2)
    total_monthly_kwh = round(total_daily_kwh * 30.0, 2)
    total_monthly_cost = round(total_monthly_kwh * TARIFF_PER_KWH, 2)

    for item in RAW_APPLIANCES:
        daily_kwh = round((item["loadWatts"] * item["dailyHours"]) / 1000.0, 2)
        monthly_kwh = round(daily_kwh * 30.0, 2)
        monthly_cost = round(monthly_kwh * TARIFF_PER_KWH, 2)
        usage_pct = round((daily_kwh / total_daily_kwh) * 100.0, 1) if total_daily_kwh > 0 else 0.0

        if daily_kwh >= 3.0:
            status = "High"
        elif daily_kwh >= 1.0:
            status = "Moderate"
        else:
            status = "Efficient"

        appliances_data.append({
            "id": item["id"],
            "name": item["name"],
            "category": item["category"],
            "loadWatts": item["loadWatts"],
            "dailyHours": item["dailyHours"],
            "dailyUsage": daily_kwh,
            "dailyKwh": daily_kwh,
            "monthlyUsage": monthly_kwh,
            "monthlyKwh": monthly_kwh,
            "monthlyCost": monthly_cost,
            "estimatedMonthlyCost": monthly_cost,
            "usagePercentage": usage_pct,
            "status": status,
            "iconName": item["iconName"],
            "efficiencyRating": item["efficiencyRating"]
        })

    # Sort appliances by usage descending
    appliances_data.sort(key=lambda x: x["dailyUsage"], reverse=True)

    # Top 3 Energy Consumers
    top_consumers = []
    for app in appliances_data[:3]:
        top_consumers.append({
            "id": app["id"],
            "name": app["name"],
            "dailyUsageKwh": app["dailyUsage"],
            "monthlyUsageKwh": app["monthlyUsage"],
            "usagePercentage": app["usagePercentage"],
            "estimatedMonthlyCost": app["monthlyCost"],
            "status": app["status"]
        })

    return {
        "appliances": appliances_data,
        "totalDailyKwh": total_daily_kwh,
        "totalMonthlyKwh": total_monthly_kwh,
        "totalMonthlyCost": total_monthly_cost,
        "topConsumers": top_consumers
    }
