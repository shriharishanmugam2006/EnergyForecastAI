from fastapi import APIRouter
from typing import List, Dict, Any

router = APIRouter(prefix="/api", tags=["Energy Analytics"])

@router.get("/energy/daily", summary="Get Daily Hourly Energy Load Readings")
def get_daily_energy():
    return {
        "date": "2026-08-08",
        "usageKwh": 8.4,
        "totalCost": 72.24,
        "peakHours": "06:00 PM – 09:00 PM",
        "hourlyReadings": [
            {"hour": "00:00", "kwh": 0.22, "cost": 1.89},
            {"hour": "04:00", "kwh": 0.18, "cost": 1.55},
            {"hour": "08:00", "kwh": 0.45, "cost": 3.87},
            {"hour": "12:00", "kwh": 0.52, "cost": 4.47},
            {"hour": "16:00", "kwh": 0.68, "cost": 5.85},
            {"hour": "18:00", "kwh": 0.95, "cost": 8.17}, # Peak
            {"hour": "20:00", "kwh": 0.88, "cost": 7.57}, # Peak
            {"hour": "22:00", "kwh": 0.41, "cost": 3.53}
        ]
    }

@router.get("/energy/weekly", summary="Get 7-Day Historical Energy Summary")
def get_weekly_energy():
    return {
        "period": "Last 7 Days",
        "totalKwh": 58.2,
        "totalCost": 500.52,
        "avgDailyKwh": 8.31,
        "days": [
            {"day": "Mon", "actual": 8.2, "predicted": 8.0, "cost": 70.52},
            {"day": "Tue", "actual": 8.5, "predicted": 8.4, "cost": 73.10},
            {"day": "Wed", "actual": 7.9, "predicted": 8.1, "cost": 67.94},
            {"day": "Thu", "actual": 9.1, "predicted": 8.8, "cost": 78.26},
            {"day": "Fri", "actual": 8.4, "predicted": 8.5, "cost": 72.24},
            {"day": "Sat", "actual": 8.8, "predicted": 9.0, "cost": 75.68},
            {"day": "Sun", "actual": 7.3, "predicted": 7.5, "cost": 62.78}
        ]
    }

@router.get("/energy/monthly", summary="Get Monthly Energy Billing & Trend Summary")
def get_monthly_energy():
    return {
        "month": "August 2026",
        "totalKwh": 254.0,
        "totalCost": 2184.4,
        "budgetThresholdKwh": 300.0,
        "budgetThresholdCost": 2500.0,
        "projectedMonthEndKwh": 272.5,
        "projectedMonthEndCost": 2343.5
    }

from backend.services.appliance_service import get_appliance_analysis

@router.get("/appliances", summary="Get Connected Smart Appliance Loads & Ranking")
def get_appliances():
    return get_appliance_analysis()


@router.get("/bills", summary="Get Electricity Bill History & Tariff Structure")
def get_bills():
    return {
        "tariffPerKwh": 8.6,
        "currency": "₹",
        "recentBills": [
            {"billId": "BILL-2026-07", "month": "July 2026", "unitsKwh": 262, "amount": 2253.20, "status": "Paid"},
            {"billId": "BILL-2026-06", "month": "June 2026", "unitsKwh": 278, "amount": 2390.80, "status": "Paid"},
            {"billId": "BILL-2026-05", "month": "May 2026", "unitsKwh": 295, "amount": 2537.00, "status": "Paid"}
        ]
    }
