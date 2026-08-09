import os
from typing import List, Dict, Any

try:
    from backend.ml.predictor import EnergyPredictor
except ImportError:
    from ml.predictor import EnergyPredictor

class ModelLoader:
    """
    Singleton Loader for ENERGYFORECAST AI Bi-LSTM Model.
    """
    def __init__(self, model_path: str = None):
        if not model_path:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(base_dir, "models", "bilstm_energy_model.json")
        
        scaler_path = os.path.join(os.path.dirname(model_path), "scaler_params.json")
        self.predictor = EnergyPredictor(model_path=model_path, scaler_path=scaler_path)

    @property
    def is_loaded(self) -> bool:
        return self.predictor.is_loaded

    def predict_sequence(self, date_str: str, historical_kwh: List[float], horizon_days: int) -> List[Dict[str, Any]]:
        return self.predictor.predict_horizon(date_str, historical_kwh, horizon_days)

