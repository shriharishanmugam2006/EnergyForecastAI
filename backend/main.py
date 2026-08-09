import os
import sys

# Ensure backend root and workspace root are in sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(backend_dir)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

try:
    try:
        from backend.database.database import init_db
        import backend.database.models
    except ImportError:
        from database.database import init_db
        import database.models
    init_db()
except Exception as e:
    print("Database init warning:", e)

try:
    from backend.routes.forecast import router as forecast_router
    from backend.routes.anomaly import router as anomaly_router
    from backend.routes.energy import router as energy_router
    from backend.routes.insights import router as insights_router
    from backend.routes.recommendations import router as recommendations_router
    from backend.routes.alerts import router as alerts_router
    from backend.routes.bills import router as bills_router
    from backend.routes.budget import router as budget_router
    from backend.routes.tariff import router as tariff_router
    from backend.routes.savings import router as savings_router
    try:
        from backend.routes.auth import router as auth_router
    except ImportError:
        auth_router = None
except ImportError:
    from routes.forecast import router as forecast_router
    from routes.anomaly import router as anomaly_router
    from routes.energy import router as energy_router
    from routes.insights import router as insights_router
    from routes.recommendations import router as recommendations_router
    from routes.alerts import router as alerts_router
    from routes.bills import router as bills_router
    from routes.budget import router as budget_router
    from routes.tariff import router as tariff_router
    from routes.savings import router as savings_router
    try:
        from routes.auth import router as auth_router
    except ImportError:
        auth_router = None

app = FastAPI(
    title="ENERGYFORECAST AI — ML Backend Microservice",
    description="Full-stack AI-ready energy forecasting, load analysis & anomaly detection microservice with Bi-LSTM model integration.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS Middleware for cross-origin requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register route modules
if auth_router:
    app.include_router(auth_router)
app.include_router(forecast_router)
app.include_router(anomaly_router)
app.include_router(energy_router)
app.include_router(insights_router)
app.include_router(recommendations_router)
app.include_router(alerts_router)
app.include_router(bills_router)
app.include_router(budget_router)
app.include_router(tariff_router)
app.include_router(savings_router)



@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "ENERGYFORECAST AI Python FastAPI Microservice",
        "version": "1.0.0",
        "ml_ready": True,
        "supported_models": ["Bi-LSTM", "LSTM", "GRU", "XGBoost", "RandomForest", "Transformer"]
    }

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8080))
    try:
        import uvicorn
        uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
    except ImportError:
        print("uvicorn not installed. Running backend application manually or via ASGI runner.")
