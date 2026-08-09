import sys
import os
import json
from datetime import datetime, timedelta

# Add backend directory to path
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from backend.database.database import init_db, SessionLocal
from backend.database.models import (
    UserModel, UserSettingsModel, EnergyDataModel,
    BillModel, ApplianceModel, AlertModel, RecommendationModel
)
from backend.services.auth_service import hash_password

def seed():
    print("Initializing Database tables...")
    init_db()

    db = SessionLocal()
    try:
        # Check if demo user exists
        demo_email = "demo@energyforecast.ai"
        user = db.query(UserModel).filter(UserModel.email == demo_email).first()
        if not user:
            print("Creating demo user...")
            user = UserModel(
                name="Demo User",
                email=demo_email,
                password_hash=hash_password("DemoPassword123!")
            )
            db.add(user)
            db.commit()
            db.refresh(user)

            settings = UserSettingsModel(
                user_id=user.id,
                monthly_budget=3000.0,
                currency="INR",
                notification_preferences=json.dumps({"emailAlerts": True, "pushNotifications": True})
            )
            db.add(settings)

            # Seed demo energy readings (last 7 days)
            now = datetime.utcnow()
            base_readings = [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4]
            for i, kwh in enumerate(base_readings):
                reading_time = now - timedelta(days=len(base_readings) - 1 - i)
                ed = EnergyDataModel(
                    user_id=user.id,
                    timestamp=reading_time,
                    energy_kwh=kwh,
                    voltage=230.0,
                    current=kwh * 0.18,
                    power=kwh * 40.0,
                    appliance="General Household"
                )
                db.add(ed)

            # Seed demo historical bills
            bills = [
                ("February 2026", 240.0, 2064.0),
                ("March 2026", 255.0, 2193.0),
                ("April 2026", 280.0, 2408.0),
                ("May 2026", 310.0, 2666.0),
                ("June 2026", 290.0, 2494.0),
                ("July 2026", 265.0, 2279.0)
            ]
            for period, kwh, amt in bills:
                b = BillModel(user_id=user.id, billing_period=period, consumption=kwh, bill_amount=amt)
                db.add(b)

            # Seed appliances
            apps = [
                ("Air Conditioner (1.5 Ton Inverter)", "HVAC", 1500.0, 6.5, 9.75, 292.5, "High"),
                ("Refrigerator (350L Frost Free)", "Kitchen", 180.0, 24.0, 4.32, 129.6, "High"),
                ("Water Heater / Geyser (15L)", "Bathroom", 2000.0, 0.8, 1.6, 48.0, "Moderate"),
                ("LED Smart Lighting (12 Bulbs)", "Lighting", 120.0, 5.0, 0.6, 18.0, "Efficient"),
                ("55\" 4K Smart OLED TV", "Entertainment", 150.0, 4.0, 0.6, 18.0, "Efficient")
            ]
            for name, cat, pr, uh, dc, mc, st in apps:
                app = ApplianceModel(
                    user_id=user.id, name=name, category=cat, power_rating=pr,
                    usage_hours=uh, daily_consumption=dc, monthly_consumption=mc, status=st
                )
                db.add(app)

            # Seed initial alert
            alert = AlertModel(
                user_id=user.id,
                alert_type="high_usage",
                severity="info",
                title="Upcoming Peak Period Warning (06:00 PM – 09:00 PM)",
                message="Grid electricity rates & household load peak during evening window.",
                read_status=False
            )
            db.add(alert)

            # Seed initial recommendation
            rec = RecommendationModel(
                user_id=user.id,
                title="Optimize Air Conditioner Thermostat to 24°C",
                message="Setting AC temperature to 24°C in Eco Mode reduces daily compressor energy draw.",
                priority="HIGH",
                estimated_saving_kwh=28.5,
                estimated_saving_cost=245.1
            )
            db.add(rec)

            db.commit()
            print("Successfully seeded demo data!")
        else:
            print("Demo user already exists.")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
