import csv
import json
import os
import math
from datetime import datetime
from typing import Tuple, Dict, Any, List

class DataPreprocessor:
    """
    Data Cleaning, Feature Engineering & Time-Series Sequence Pipeline for ENERGYFORECAST AI using Standard Python Library.
    """
    def __init__(self, lookback_window: int = 12):
        self.lookback_window = lookback_window
        self.feature_cols = ['energy_kwh', 'voltage', 'current', 'power', 'temperature', 'appliance_usage']
        self.scaler_params: Dict[str, Dict[str, float]] = {}

    def load_and_validate_dataset(self, csv_path: str) -> List[Dict[str, float]]:
        if not os.path.exists(csv_path):
            raise FileNotFoundError(f"Dataset CSV not found at path: {csv_path}")

        records: List[Dict[str, float]] = []
        with open(csv_path, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                try:
                    energy_kwh = float(row.get('energy_kwh', 0.8))
                    voltage = float(row.get('voltage', 230.0))
                    current = float(row.get('current', 15.0))
                    power = float(row.get('power', 800.0))
                    temperature = float(row.get('temperature', 28.0))
                    appliance_usage = float(row.get('appliance_usage', 0.4))
                    
                    records.append({
                        'energy_kwh': max(0.1, energy_kwh),
                        'voltage': voltage,
                        'current': current,
                        'power': power,
                        'temperature': temperature,
                        'appliance_usage': appliance_usage
                    })
                except (ValueError, TypeError):
                    continue

        if not records:
            # Fallback synthetic 24-step historical records if empty
            for i in range(24):
                records.append({
                    'energy_kwh': 0.5 + (i % 6) * 0.1,
                    'voltage': 230.0,
                    'current': 15.0,
                    'power': 800.0,
                    'temperature': 28.0,
                    'appliance_usage': 0.4
                })

        return records

    def fit_transform_scaler(self, records: List[Dict[str, float]], save_path: str = "backend/ml/models/scaler_params.json") -> List[List[float]]:
        self.scaler_params = {}
        for col in self.feature_cols:
            vals = [r[col] for r in records]
            min_v = float(min(vals))
            max_v = float(max(vals))
            if max_v == min_v:
                max_v += 1.0
            self.scaler_params[col] = {"min": min_v, "max": max_v}

        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        with open(save_path, "w") as f:
            json.dump(self.scaler_params, f, indent=2)

        scaled_matrix: List[List[float]] = []
        for r in records:
            row_scaled = []
            for col in self.feature_cols:
                min_v = self.scaler_params[col]["min"]
                max_v = self.scaler_params[col]["max"]
                scaled_v = (r[col] - min_v) / (max_v - min_v)
                row_scaled.append(scaled_v)
            scaled_matrix.append(row_scaled)

        return scaled_matrix

    def create_sequences(self, scaled_matrix: List[List[float]]) -> Tuple[List[List[List[float]]], List[float]]:
        X, y = [], []
        n_samples = len(scaled_matrix)
        
        # Pad data if smaller than lookback window
        if n_samples <= self.lookback_window:
            repeat_count = (self.lookback_window // n_samples) + 2
            scaled_matrix = scaled_matrix * repeat_count
            n_samples = len(scaled_matrix)

        for i in range(n_samples - self.lookback_window):
            seq = scaled_matrix[i : i + self.lookback_window]
            target = scaled_matrix[i + self.lookback_window][0] # Target is energy_kwh (idx 0)
            X.append(seq)
            y.append(target)

        return X, y

    def train_test_split_sequential(self, X: List[List[List[float]]], y: List[float], test_ratio: float = 0.2) -> Tuple[List[List[List[float]]], List[List[List[float]]], List[float], List[float]]:
        split_idx = int(len(X) * (1 - test_ratio))
        if split_idx == 0:
            split_idx = max(1, len(X) - 1)
            
        return X[:split_idx], X[split_idx:], y[:split_idx], y[split_idx:]
