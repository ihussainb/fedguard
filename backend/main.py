import torch
import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import os
import shap 

# --- Import your PyTorch model and Pydantic schema ---
from models.model import FraudModel

class Transaction(BaseModel):
    Time: float
    V1: float; V2: float; V3: float; V4: float; V5: float
    V6: float; V7: float; V8: float; V9: float; V10: float
    V11: float; V12: float; V13: float; V14: float; V15: float
    V16: float; V17: float; V18: float; V19: float; V20: float
    V21: float; V22: float; V23: float; V24: float; V25: float
    V26: float; V27: float; V28: float
    Amount: float

# --- Configuration ---
MODEL_PATH = os.path.join("models", "global_model.pt")
STREAM_DATA_PATH = os.path.join("data", "stream_sample.csv")
INPUT_DIM = 30

# --- FastAPI App Initialization ---
app = FastAPI(title="Federated Fraud Detection API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# --- Model Loading ---
model = None
try:
    model = FraudModel(input_dim=INPUT_DIM)
    model.load_state_dict(torch.load(MODEL_PATH))
    model.eval()
    print(f"Successfully loaded model from {MODEL_PATH}")
except Exception as e:
    print(f"Error loading model: {e}")

# --- SHAP Explainer Initialization ---
explainer = None
if model:
    try:
        print("Creating combined background dataset for SHAP explainer...")
        df_a = pd.read_csv("data/bank_a_train.csv").drop("Class", axis=1).sample(34, random_state=42)
        df_b = pd.read_csv("data/bank_b_train.csv").drop("Class", axis=1).sample(33, random_state=42)
        df_c = pd.read_csv("data/bank_c_train.csv").drop("Class", axis=1).sample(33, random_state=42)
        background_df = pd.concat([df_a, df_b, df_c])
        background_tensor = torch.tensor(background_df.values, dtype=torch.float32)
        print(f"Background dataset created with {len(background_df)} samples.")

        # GradientExplainer is often more stable for models with ReLU activations.
        explainer = shap.GradientExplainer(model, background_tensor)
        
        print("Successfully created SHAP GradientExplainer from combined data.")
    except Exception as e:
        print(f"Could not create SHAP explainer: {e}")


# --- Function to generate a text summary from SHAP values ---
def generate_text_explanation(shap_dict: dict, top_n: int = 3):
    if not shap_dict:
        return "No explanation available."

    # Sort features by the absolute magnitude of their SHAP values
    # Handle case where SHAP values might be lists or nested structures
    def get_shap_value(val):
        if isinstance(val, (list, tuple)):
            return val[0] if len(val) > 0 else 0.0
        return float(val)
    
    sorted_features = sorted(shap_dict.items(), key=lambda item: abs(get_shap_value(item[1])), reverse=True)
    
    # Get the top N most influential features
    top_features = sorted_features[:top_n]

    # Describe the top contributors
    positive_contributors = [f"{name} ({get_shap_value(val):.2f})" for name, val in top_features if get_shap_value(val) > 0]
    negative_contributors = [f"{name} ({get_shap_value(val):.2f})" for name, val in top_features if get_shap_value(val) <= 0]
    
    summary = f"The model's prediction was primarily driven by these top {len(top_features)} features. "
    
    if positive_contributors:
        summary += f"Factors increasing the fraud score: {', '.join(positive_contributors)}. "
    if negative_contributors:
        summary += f"Factors decreasing the fraud score: {', '.join(negative_contributors)}. "
        
    return summary.strip()


# --- Reusable Prediction Function  ---
def run_prediction(transaction_dict: dict):
    """
    Runs a prediction on a transaction, generates SHAP values, and a text summary.
    """
    if model is None:
        return {"error": "Model not loaded"}

    # Prepare the input tensor
    df = pd.DataFrame([transaction_dict])
    required_cols = [f'V{i}' for i in range(1, 29)] + ['Time', 'Amount']
    df = df[required_cols] # Enforce column order
    X = torch.tensor(df.values, dtype=torch.float32)

    # Get the model's prediction
    with torch.no_grad():
        logits = model(X)
        probability = torch.sigmoid(logits).item()
    is_fraud = bool(probability > 0.5)

    # Generate SHAP explanations
    shap_values_dict = None
    if explainer is not None:
        try:
            shap_values_tensor = explainer.shap_values(X)
            
            # Handle different SHAP output formats
            if isinstance(shap_values_tensor, list):
                # If it's a list, take the first element (usually for binary classification)
                shap_values_array = shap_values_tensor[0]
            else:
                shap_values_array = shap_values_tensor
            
            # Ensure we have a 2D array and take the first row
            if shap_values_array.ndim > 1:
                shap_values_list = shap_values_array[0].tolist()
            else:
                shap_values_list = shap_values_array.tolist()
            
            # This correctly creates a dictionary mapping each feature to a single float value
            # Extract values from single-element lists if needed
            shap_values_dict = {}
            for col, val in zip(required_cols, shap_values_list):
                if isinstance(val, list) and len(val) == 1:
                    shap_values_dict[col] = val[0]  # Extract the single value from the list
                else:
                    shap_values_dict[col] = val

        except Exception as e:
            # If SHAP fails, we log it but don't crash the request
            print(f"SHAP explanation failed: {e}")

    # Generate the human-readable text summary from the SHAP values
    text_summary = generate_text_explanation(shap_values_dict)

    # Return the final, complete response
    return {
        "fraud_probability": probability,
        "is_fraud": is_fraud,
        "explanation_summary": text_summary,
        "feature_contributions": shap_values_dict
    }

# --- API Endpoints ---
@app.get("/")
def read_root():
    return {"status": "ok"}

@app.post("/predict")
def predict_fraud(transaction: Transaction):
    try:
        result = run_prediction(transaction.model_dump())
        return result
    except Exception as e:
        return {"error": f"An error occurred during prediction: {e}"}

# WebSocket endpoint also benefits from the updated run_prediction function
@app.websocket("/ws/transactions")
async def stream_transactions(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket client connected.")
    try:
        df_stream = pd.read_csv(STREAM_DATA_PATH)
        for _, row in df_stream.iterrows():
            transaction_data = row.to_dict()
            prediction_result = run_prediction(transaction_data)
            response_data = {"transaction": transaction_data, "prediction": prediction_result}
            await websocket.send_json(response_data)
            await asyncio.sleep(1)
    except WebSocketDisconnect:
        print("WebSocket client disconnected.")
    except Exception as e:
        error_msg = {"error": f"An error occurred during streaming: {str(e)}"}
        await websocket.send_json(error_msg)
    finally:
        print("Closing WebSocket connection.")