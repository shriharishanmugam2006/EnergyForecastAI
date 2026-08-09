# ENERGYFORECAST AI — Python FastAPI & Bi-LSTM ML Backend Microservice

This service hosts the Python FastAPI microservice and trained Bidirectional LSTM neural network model for ENERGYFORECAST AI.

## Quick Start

```bash
# 1. Train the Bi-LSTM neural model
PYTHONPATH=. python3 ml/train_model.py --data data/sample_energy.csv --output ml/models/bilstm_energy_model.json

# 2. Start the FastAPI server
PYTHONPATH=. uvicorn main:app --reload --port 8000
```

- **Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

## Model Architecture
- **Input Layer:** Sequence window (Lookback = 12 steps) with normalized features (`energy_kwh`, `voltage`, `current`, `power`, `temperature`, `appliance_usage`).
- **Bi-LSTM Hidden Layer:** Bidirectional Recurrent LSTM cells (Forward pass + Backward pass).
- **Dense Output Layer:** Linear projection layer returning target predicted kWh energy consumption.
- **Evaluation Metrics:** Evaluated on test split for MAE, RMSE, MAPE, and model accuracy score.
