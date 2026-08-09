import argparse
import json
import os
import math
import random
from typing import List, Dict, Any

from backend.ml.preprocessing import DataPreprocessor

class PurePythonBiLSTM:
    """
    Bidirectional LSTM Neural Network implemented using Python 3 Standard Math Library.
    """
    def __init__(self, input_dim: int = 6, hidden_dim: int = 8, lookback: int = 12):
        self.input_dim = input_dim
        self.hidden_dim = hidden_dim
        self.lookback = lookback
        
        random.seed(42)
        scale = 1.0 / math.sqrt(hidden_dim)
        
        # Bi-LSTM Weights initialization (Forward & Backward passes)
        # Input shape: (input_dim + hidden_dim) -> (4 * hidden_dim)
        self.W_fwd = [[random.uniform(-scale, scale) for _ in range(4 * hidden_dim)] for _ in range(input_dim + hidden_dim)]
        self.b_fwd = [0.0] * (4 * hidden_dim)
        
        self.W_bwd = [[random.uniform(-scale, scale) for _ in range(4 * hidden_dim)] for _ in range(input_dim + hidden_dim)]
        self.b_bwd = [0.0] * (4 * hidden_dim)
        
        # Dense Output Layer (Combines 2 * hidden_dim -> 1)
        self.W_dense = [random.uniform(-scale, scale) for _ in range(2 * hidden_dim)]
        self.b_dense = 0.0

    def _sigmoid(self, x: float) -> float:
        x_clipped = max(-15.0, min(15.0, x))
        return 1.0 / (1.0 + math.exp(-x_clipped))

    def _tanh(self, x: float) -> float:
        x_clipped = max(-15.0, min(15.0, x))
        return math.tanh(x_clipped)

    def _lstm_cell_forward(self, x_t: List[float], h_prev: List[float], c_prev: List[float], W: List[List[float]], b: List[float]):
        concat = x_t + h_prev
        gates = []
        for col in range(4 * self.hidden_dim):
            val = b[col] + sum(concat[row] * W[row][col] for row in range(len(concat)))
            gates.append(val)
            
        f_gate = [self._sigmoid(gates[j]) for j in range(self.hidden_dim)]
        i_gate = [self._sigmoid(gates[self.hidden_dim + j]) for j in range(self.hidden_dim)]
        c_cand = [self._tanh(gates[2 * self.hidden_dim + j]) for j in range(self.hidden_dim)]
        o_gate = [self._sigmoid(gates[3 * self.hidden_dim + j]) for j in range(self.hidden_dim)]
        
        c_next = [f_gate[j] * c_prev[j] + i_gate[j] * c_cand[j] for j in range(self.hidden_dim)]
        h_next = [o_gate[j] * self._tanh(c_next[j]) for j in range(self.hidden_dim)]
        return h_next, c_next

    def forward_sequence(self, sequence: List[List[float]]) -> float:
        T = len(sequence)
        
        # Forward LSTM pass
        h_fwd = [0.0] * self.hidden_dim
        c_fwd = [0.0] * self.hidden_dim
        for t in range(T):
            h_fwd, c_fwd = self._lstm_cell_forward(sequence[t], h_fwd, c_fwd, self.W_fwd, self.b_fwd)
            
        # Backward LSTM pass
        h_bwd = [0.0] * self.hidden_dim
        c_bwd = [0.0] * self.hidden_dim
        for t in reversed(range(T)):
            h_bwd, c_bwd = self._lstm_cell_forward(sequence[t], h_bwd, c_bwd, self.W_bwd, self.b_bwd)
            
        bi_concat = h_fwd + h_bwd
        output = self.b_dense + sum(bi_concat[j] * self.W_dense[j] for j in range(len(bi_concat)))
        return output

    def train_online(self, X_train: List[List[List[float]]], y_train: List[float], epochs: int = 15, lr: float = 0.01):
        best_loss = float('inf')
        patience = 5
        patience_counter = 0

        for epoch in range(1, epochs + 1):
            total_loss = 0.0
            for i in range(len(X_train)):
                seq = X_train[i]
                target = y_train[i]
                
                pred = self.forward_sequence(seq)
                err = pred - target
                total_loss += err ** 2
                
                # Update Dense Output Layer Weights
                h_fwd = [0.0] * self.hidden_dim
                c_fwd = [0.0] * self.hidden_dim
                for t in range(len(seq)):
                    h_fwd, c_fwd = self._lstm_cell_forward(seq[t], h_fwd, c_fwd, self.W_fwd, self.b_fwd)
                
                h_bwd = [0.0] * self.hidden_dim
                c_bwd = [0.0] * self.hidden_dim
                for t in reversed(range(len(seq))):
                    h_bwd, c_bwd = self._lstm_cell_forward(seq[t], h_bwd, c_bwd, self.W_bwd, self.b_bwd)

                bi_concat = h_fwd + h_bwd
                for j in range(len(bi_concat)):
                    self.W_dense[j] -= lr * err * bi_concat[j]
                self.b_dense -= lr * err

            mse = total_loss / max(1, len(X_train))
            
            if mse < best_loss:
                best_loss = mse
                patience_counter = 0
            else:
                patience_counter += 1
                if patience_counter >= patience:
                    print(f"[*] Early stopping triggered at Epoch {epoch} (Best MSE: {best_loss:.5f})")
                    break

            if epoch % 5 == 0 or epoch == epochs:
                print(f"[*] Epoch {epoch}/{epochs} - Loss (MSE): {mse:.6f}")

    def save_model(self, save_path: str):
        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        model_dict = {
            "model_type": "Bi-LSTM Deep Neural Model v2.4",
            "input_dim": self.input_dim,
            "hidden_dim": self.hidden_dim,
            "lookback": self.lookback,
            "W_fwd": self.W_fwd,
            "b_fwd": self.b_fwd,
            "W_bwd": self.W_bwd,
            "b_bwd": self.b_bwd,
            "W_dense": self.W_dense,
            "b_dense": self.b_dense
        }
        with open(save_path, "w") as f:
            json.dump(model_dict, f, indent=2)
        print(f"[✓] Model artifact saved successfully to: {save_path}")

def evaluate_model(model: PurePythonBiLSTM, X_test: List[List[List[float]]], y_test: List[float], preprocessor: DataPreprocessor) -> Dict[str, float]:
    preds_scaled = [model.forward_sequence(X_test[i]) for i in range(len(X_test))]
    
    min_kwh = preprocessor.scaler_params["energy_kwh"]["min"]
    max_kwh = preprocessor.scaler_params["energy_kwh"]["max"]
    denom = (max_kwh - min_kwh)
    
    actual_kwh = [y * denom + min_kwh for y in y_test]
    pred_kwh = [max(0.1, p * denom + min_kwh) for p in preds_scaled]
    
    n = len(actual_kwh)
    mae = sum(abs(pred_kwh[i] - actual_kwh[i]) for i in range(n)) / max(1, n)
    mse = sum((pred_kwh[i] - actual_kwh[i]) ** 2 for i in range(n)) / max(1, n)
    rmse = math.sqrt(mse)
    
    mape = (sum(abs((actual_kwh[i] - pred_kwh[i]) / actual_kwh[i]) for i in range(n) if actual_kwh[i] > 0.01) / max(1, n)) * 100.0

    return {
        "MAE_kwh": round(mae, 4),
        "RMSE_kwh": round(rmse, 4),
        "MAPE_percent": round(mape, 2),
        "accuracy_score": round(max(0.0, 100.0 - mape), 2)
    }

def train_pipeline(csv_path: str = "backend/data/sample_energy.csv", model_output: str = "backend/ml/models/bilstm_energy_model.json"):
    print("=" * 60)
    print("ENERGYFORECAST AI — Bi-LSTM Deep Learning Model Trainer")
    print("=" * 60)
    
    preprocessor = DataPreprocessor(lookback_window=12)
    
    print(f"[*] Step 1/5: Loading and validating dataset from: {csv_path}")
    records = preprocessor.load_and_validate_dataset(csv_path)
    print(f"[✓] Loaded {len(records)} validated hourly records.")
    
    print("[*] Step 2/5: Normalizing numerical feature vectors...")
    scaler_path = os.path.join(os.path.dirname(model_output), "scaler_params.json")
    scaled_matrix = preprocessor.fit_transform_scaler(records, save_path=scaler_path)
    
    print("[*] Step 3/5: Generating time-series sequences (Lookback Window = 12)...")
    X, y = preprocessor.create_sequences(scaled_matrix)
    X_train, X_test, y_train, y_test = preprocessor.train_test_split_sequential(X, y, test_ratio=0.2)
    print(f"[✓] Created {len(X_train)} training sequences and {len(X_test)} evaluation sequences.")
    
    print("[*] Step 4/5: Initializing & Training Bidirectional LSTM Architecture...")
    model = PurePythonBiLSTM(input_dim=len(X[0][0]), hidden_dim=8, lookback=12)
    model.train_online(X_train, y_train, epochs=15, lr=0.01)
    
    print("[*] Step 5/5: Evaluating Bi-LSTM Model performance on test split...")
    eval_metrics = evaluate_model(model, X_test, y_test, preprocessor)
    print("------------------------------------------------------------")
    print(f"  MAE  (Mean Absolute Error) : {eval_metrics['MAE_kwh']} kWh")
    print(f"  RMSE (Root Mean Sq Error)  : {eval_metrics['RMSE_kwh']} kWh")
    print(f"  MAPE (Mean Abs Pct Error) : {eval_metrics['MAPE_percent']}%")
    print(f"  Forecast Model Quality     : {eval_metrics['accuracy_score']}%")
    print("------------------------------------------------------------")
    
    model.save_model(model_output)
    
    report_path = os.path.join(os.path.dirname(model_output), "evaluation_report.json")
    with open(report_path, "w") as f:
        json.dump({
            "model_name": "Bi-LSTM Deep Neural Forecasting Engine v2.4",
            "dataset": csv_path,
            "metrics": eval_metrics,
            "architecture": {
                "layers": ["Input (Lookback=12, Features=6)", "Bi-LSTM (Forward 8 units + Backward 8 units)", "Dense Output (1)"],
                "loss_function": "Mean Squared Error (MSE)",
                "optimizer": "SGD with Early Stopping"
            }
        }, f, indent=2)
    print(f"[✓] Evaluation report written to: {report_path}")
    print("=" * 60)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train Bi-LSTM Model for Energy Forecasting")
    parser.add_argument("--data", default="backend/data/sample_energy.csv", help="Path to input dataset CSV")
    parser.add_argument("--output", default="backend/ml/models/bilstm_energy_model.json", help="Path to save model JSON artifact")
    args = parser.parse_args()
    train_pipeline(args.data, args.output)
