import os
from typing import List, Dict, Any
from backend.services.appliance_service import get_appliance_analysis

TARIFF_PER_KWH = float(os.getenv("ELECTRICITY_TARIFF_PER_KWH", "8.60"))

def generate_recommendations(current_kwh: float = 8.4) -> Dict[str, Any]:
    app_analysis = get_appliance_analysis()
    appliances = app_analysis["appliances"]

    recs: List[Dict[str, Any]] = []

    # Check AC usage
    ac_app = next((a for a in appliances if "ac" in a["id"] or "Air Conditioner" in a["name"]), None)
    if ac_app and ac_app["dailyUsage"] > 2.0:
        daily_saving_kwh = round(ac_app["dailyUsage"] * 0.25, 2)
        monthly_saving_kwh = round(daily_saving_kwh * 30.0, 1)
        monthly_saving_cost = round(monthly_saving_kwh * TARIFF_PER_KWH, 2)

        recs.append({
            "id": "rec_ac_eco",
            "title": "Optimize Air Conditioner Thermostat to 24°C",
            "message": f"Your AC draws {ac_app['dailyUsage']} kWh daily. Setting the temperature to 24°C in Eco Mode reduces compressor duty cycle by 25%.",
            "priority": "HIGH",
            "category": "HVAC Cooling",
            "estimatedSavingKwh": monthly_saving_kwh,
            "estimatedSavingCost": monthly_saving_cost,
            "estimatedMonthlySaving": monthly_saving_cost,
            "actionText": "Enable Eco Thermostat",
            "applied": False
        })

    # Check Water Heater / Geyser
    geyser_app = next((a for a in appliances if "geyser" in a["id"] or "Water Heater" in a["name"]), None)
    if geyser_app and geyser_app["dailyUsage"] > 1.0:
        daily_saving_kwh = round(geyser_app["dailyUsage"] * 0.30, 2)
        monthly_saving_kwh = round(daily_saving_kwh * 30.0, 1)
        monthly_saving_cost = round(monthly_saving_kwh * TARIFF_PER_KWH, 2)

        recs.append({
            "id": "rec_geyser_timer",
            "title": "Install Smart Plug Timer on Water Heater",
            "message": f"Geyser runs for {geyser_app['dailyHours']} hours. Installing a timer plug prevents automatic reheating outside morning bath hours.",
            "priority": "MEDIUM",
            "category": "Heating & Water",
            "estimatedSavingKwh": monthly_saving_kwh,
            "estimatedSavingCost": monthly_saving_cost,
            "estimatedMonthlySaving": monthly_saving_cost,
            "actionText": "Configure Timer Plug",
            "applied": False
        })

    # Shift load away from peak period
    peak_daily_saving_kwh = round(current_kwh * 0.12, 2)
    peak_monthly_saving_kwh = round(peak_daily_saving_kwh * 30.0, 1)
    peak_monthly_saving_cost = round(peak_monthly_saving_kwh * TARIFF_PER_KWH, 2)

    recs.append({
        "id": "rec_peak_shift",
        "title": "Shift Heavy Laundry & Dishwashing to Off-Peak Hours",
        "message": "Running washing machines and heavy appliances before 05:00 PM avoids high grid peak window (06:00 PM – 09:00 PM).",
        "priority": "MEDIUM",
        "category": "Peak Load Shifting",
        "estimatedSavingKwh": peak_monthly_saving_kwh,
        "estimatedSavingCost": peak_monthly_saving_cost,
        "estimatedMonthlySaving": peak_monthly_saving_cost,
        "actionText": "Schedule Off-Peak",
        "applied": False
    })

    # Standby Power Elimination
    standby_monthly_kwh = 12.0
    standby_monthly_cost = round(standby_monthly_kwh * TARIFF_PER_KWH, 2)
    recs.append({
        "id": "rec_vampire_load",
        "title": "Eliminate Standby Phantom Loads on TV & Entertainment",
        "message": "OLED TV and audio setups draw up to 15W in phantom standby mode when plugged in continuously.",
        "priority": "LOW",
        "category": "Phantom Power",
        "estimatedSavingKwh": standby_monthly_kwh,
        "estimatedSavingCost": standby_monthly_cost,
        "estimatedMonthlySaving": standby_monthly_cost,
        "actionText": "Enable Master Strip",
        "applied": False
    })

    return {
        "recommendations": recs,
        "totalPotentialMonthlySavingsCost": sum(r["estimatedSavingCost"] for r in recs)
    }
