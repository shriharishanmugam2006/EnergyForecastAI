# ENERGYFORECAST AI — Real AI Bi-LSTM Energy Forecasting Platform

ENERGYFORECAST AI is a full-stack, AI-driven smart energy monitoring, forecasting, and anomaly detection platform. It features a trained **Bidirectional Long Short-Term Memory (Bi-LSTM)** neural network architecture to predict future electricity consumption in kWh, estimate billing costs, detect load spikes, and deliver personalized energy-saving recommendations.

---

## 🏗️ Architecture Overview

```
Frontend (React + Vite + Tailwind)
       │
       ▼
forecastApiService / API Layer (/api/forecast, /api/anomaly)
       │
       ├─────────────────────────────────┐
       ▼                                 ▼
Node.js Express Proxy            Python FastAPI Backend Microservice
(Port 3000)                      (http://localhost:8000)
       │                                 │
       ▼                                 ▼
Deterministic Fallback Engine     Bi-LSTM Neural Engine (bilstm_energy_model.json)
```

---

## 📁 Repository Structure

```
├── backend/                  # Python FastAPI Backend & ML Pipeline
│   ├── main.py               # FastAPI Entrypoint & Routes
│   ├── requirements.txt      # Dependencies
│   ├── data/                 # Training Datasets
│   │   └── sample_energy.csv # Sample hourly energy consumption CSV
│   ├── ml/                   # Machine Learning Model Pipeline
│   │   ├── preprocessing.py  # Data cleaning, normalization & sequencing
│   │   ├── train_model.py    # Bi-LSTM Neural Model Training Script
│   │   ├── predictor.py      # Inference predictor engine
│   │   ├── model_loader.py   # Model artifact loader
│   │   └── models/           # Trained Model Artifacts
│   │       ├── bilstm_energy_model.json # Saved model weights
│   │       ├── scaler_params.json       # Feature scaling parameters
│   │       └── evaluation_report.json   # MAE, RMSE, MAPE metrics
│   ├── routes/               # API Endpoint handlers
│   │   ├── forecast.py       # POST /api/forecast
│   │   ├── anomaly.py        # POST /api/anomaly
│   │   └── energy.py         # GET /api/energy/*, /api/appliances, /api/bills
│   ├── services/             # Core Business Logic
│   │   ├── forecast_service.py
│   │   └── anomaly_service.py
│   └── models/               # Pydantic Schemas & DTOs
│       └── schemas.py
├── src/                      # React Frontend Source Code
│   ├── pages/                # Dashboard, Energy Forecast, AI Insights, Appliances, Budget & Bills
│   ├── services/             # API Connectors (forecastApiService.ts, energyDataService.ts)
│   └── types.ts              # TypeScript Type Interfaces
└── server.ts                 # Full-stack Node.js + Express API Server & Proxy
```

---

## 📊 Dataset Format

The Bi-LSTM pipeline ingests hourly or sub-hourly load profile CSV files formatted with the following columns:

| Column Name | Type | Mandatory? | Description |
| :--- | :--- | :--- | :--- |
| `date` | String (`YYYY-MM-DD`) | **Yes** | Date of reading |
| `time` | String (`HH:MM:SS`) | Optional | Time of reading (defaults to `00:00:00`) |
| `energy_kwh` | Float | **Yes** | Active power energy load reading in kWh |
| `voltage` | Float | Optional | Voltage RMS reading in Volts (e.g. `230.0`) |
| `current` | Float | Optional | Current load in Amperes (e.g. `15.2`) |
| `power` | Float | Optional | Active power draw in Watts (e.g. `850.0`) |
| `temperature` | Float | Optional | Ambient temperature in °C (e.g. `32.0`) |
| `appliance_usage` | Float | Optional | Aggregate appliance load ratio |

---

## ⚡ Training the Bi-LSTM Model

To train or retrain the Bi-LSTM neural model on a dataset:

```bash
# Run training pipeline
PYTHONPATH=. python3 backend/ml/train_model.py --data backend/data/sample_energy.csv --output backend/ml/models/bilstm_energy_model.json
```

### Evaluation Output Metrics
Upon training completion, the evaluation pipeline computes test metrics and saves `backend/ml/models/evaluation_report.json`:
- **MAE (Mean Absolute Error):** Average kWh prediction offset
- **RMSE (Root Mean Square Error):** Penalty metric for large forecast deviations
- **MAPE (Mean Absolute Percentage Error):** Relative percentage error on test sequences
- **Forecast Model Quality:** `max(0, 100 - MAPE)` score

---

## 🚀 Running the Python FastAPI Backend

```bash
# Start the FastAPI microservice on port 8000
PYTHONPATH=. uvicorn backend.main:app --reload --port 8000
```

- **Interactive API Documentation (Swagger UI):** `http://localhost:8000/docs`
- **Health Check Endpoint:** `http://localhost:8000/api/health`

---

## 🌐 API Endpoint Specification

### 1. `POST /api/forecast`
Generates 1-day, 7-day, or 30-day predicted energy usage profiles using the trained Bi-LSTM model.

**Request Payload:**
```json
{
  "horizonDays": 1,
  "payload": {
    "dateStr": "2026-08-08",
    "historicalKwh": [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4],
    "voltageVolts": 230,
    "currentAmperes": 15.2,
    "temperatureCelsius": 32.0
  }
}
```

**Response Payload:**
```json
{
  "predictedConsumption": 8.54,
  "predictedCost": 73.44,
  "confidence": 94.8,
  "peakPeriod": "06:00 PM – 09:00 PM",
  "forecastDate": "2026-08-09",
  "isRealML": true,
  "modelName": "Bi-LSTM Deep Neural Engine v2.4",
  "forecasts": [ ... ]
}
```

### 2. `POST /api/anomaly`
Evaluates energy consumption against rolling historical baselines to flag unusual consumption spikes.

---

## 🗄️ Database & Authentication Layer

ENERGYFORECAST AI includes a complete persistent database and JWT authentication layer.

* **Development Database:** SQLite (`./backend/database/energyforecast.db`)
* **Production Database Compatibility:** PostgreSQL (via SQLAlchemy ORM in `backend/database/database.py`)
* **Authentication:** Password hashing with PBKDF2 HMAC SHA-256 and JWT access tokens.
* **User Data Isolation:** Every query (Bills, Appliances, Alerts, Recommendations, Settings, Energy Records) is strictly scoped by `user_id`.

### Database Schema Tables
1. `users`: User identity & password hashes
2. `user_settings`: User budget, tariff configuration, notification preferences, currency
3. `energy_data`: Historical energy readings
4. `bills`: Past billing statements
5. `appliances`: Monitored household appliances
6. `alerts`: System load alerts & anomaly notifications
7. `recommendations`: Energy saving recommendations

---

## 🔑 Authentication API Routes

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new user account with hashed password |
| `POST` | `/api/auth/login` | Authenticate user & return JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile & settings |
| `PUT` | `/api/auth/profile` | Update user name, email, budget, and settings |
| `POST` | `/api/auth/logout` | Invalidate user session |

---

## ⚙️ Demo Data Seeding Script

To seed sample development data manually into SQLite (does NOT run automatically):

```bash
python3 seed_demo_data.py
```

---

## 🔒 API Security & Environment Variables

Copy `.env.example` to `.env` to configure your environment variables:

```bash
cp .env.example .env
```

Available variables:
- `PORT`: Server port (default: 3000)
- `JWT_SECRET`: Key used for signing JWT access tokens
- `DATABASE_URL`: Connection string for SQLite or PostgreSQL (`sqlite:///./backend/database/energyforecast.db`)
- `FORECAST_API_URL`: ML microservice endpoint (`http://localhost:8000/api/forecast`)
- `ELECTRICITY_TARIFF_PER_KWH`: Default tariff rate per kWh (e.g., 8.6)
- `GEMINI_API_KEY`: Server-side Gemini API key for AI Advisor


---

## 🧪 Verification & Testing Flow

1. **Login:** Access default account dashboard
2. **Dashboard:** Displays real-time usage, predicted monthly bill, and live status badge
3. **Energy Forecast:** Toggle 1-Day, 7-Day, 30-Day horizons powered by Bi-LSTM model
4. **Appliances:** Inspect load breakdowns fetched from `/api/appliances`
5. **AI Insights:** Real-time anomaly alerts evaluated via `POST /api/anomaly`
6. **Budget & Bills:** Syncs spending targets and historic billing statements via `/api/bills`
