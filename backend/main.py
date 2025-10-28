import torch
import torch
import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import os
import shap
import mlflow
from mlflow.tracking import MlflowClient
from functools import lru_cache
from typing import Optional
from sklearn.preprocessing import StandardScaler
import sys
import shutil
import subprocess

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

class PredictionRequest(BaseModel):
    transaction: Transaction
    model_version: Optional[str] = "Production"

# --- Configuration ---
MODEL_PATH = os.path.join("models", "global_model.pt")
STREAM_DATA_PATH = os.path.join("data", "stream_sample.csv")
INPUT_DIM = 30

MLFLOW_TRACKING_URI = "file:./mlruns"
REGISTERED_MODEL_NAME = "federated-fraud-model"
MODEL_ALIAS = "Production"

# --- FastAPI App Initialization ---
app = FastAPI(title="Federated Fraud Detection API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# Global variables to hold the loaded model and explainer
model = None
explainer = None

@app.on_event("startup")
def load_production_model_and_explainer():
    """This function runs when the FastAPI server starts up."""
    global model, explainer
    
    try:
        # Set the MLflow tracking URI to find the mlruns folder
        mlflow.set_tracking_uri(MLFLOW_TRACKING_URI)
        
        # Construct the model URI to fetch the "Production" model
        model_uri = f"models:/{REGISTERED_MODEL_NAME}@{MODEL_ALIAS}"
        print(f"Loading model from MLflow registry: {model_uri}")
        
        # Load the PyTorch model from MLflow
        model = mlflow.pytorch.load_model(model_uri)
        model.eval()
        print("Successfully loaded model from MLflow registry.")

        # --- Initialize SHAP Explainer with the newly loaded model ---
        print("Creating SHAP explainer for the loaded model...")
        background_df = pd.concat([
            pd.read_csv("data/bank_a_train.csv").drop("Class", axis=1).sample(34, random_state=42),
            pd.read_csv("data/bank_b_train.csv").drop("Class", axis=1).sample(33, random_state=42),
            pd.read_csv("data/bank_c_train.csv").drop("Class", axis=1).sample(33, random_state=42),
        ])
        background_tensor = torch.tensor(background_df.values, dtype=torch.float32)
        
        explainer = shap.GradientExplainer(model, background_tensor)
        print("Successfully created SHAP GradientExplainer.")

    except Exception as e:
        print(f"FATAL: Could not load model from MLflow on startup: {e}")
        print("Please ensure a model has been trained and a version is set to 'Production' in the MLflow UI.")
        model = None
        explainer = None

# --- Function to generate a text summary from SHAP values ---
def generate_text_explanation(shap_dict: dict, top_n: int = 3):
    if not shap_dict:
        return "No explanation available."

    def get_shap_value(val):
        if isinstance(val, (list, tuple)):
            return val[0] if len(val) > 0 else 0.0
        return float(val)

    sorted_features = sorted(shap_dict.items(), key=lambda item: abs(get_shap_value(item[1])), reverse=True)
    top_features = sorted_features[:top_n]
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

    df = pd.DataFrame([transaction_dict])

    # --- Add scaling ---
    scaler = StandardScaler()
    if 'Amount' in df.columns:
        df['Amount'] = scaler.fit_transform(df[['Amount']])
    if 'Time' in df.columns:
        df['Time'] = scaler.fit_transform(df[['Time']])

    # Enforce column order (this logic is unchanged)
    required_cols = [f'V{i}' for i in range(1, 29)] + ['Time', 'Amount']
    df = df[required_cols]
    X = torch.tensor(df.values, dtype=torch.float32)

    with torch.no_grad():
        logits = model(X)
        probability = torch.sigmoid(logits).item()
    is_fraud = bool(probability > 0.5)

    shap_values_dict = None
    if explainer is not None:
        try:
            shap_values_tensor = explainer.shap_values(X)
            if isinstance(shap_values_tensor, list):
                shap_values_array = shap_values_tensor[0]
            else:
                shap_values_array = shap_values_tensor
            if hasattr(shap_values_array, "ndim") and shap_values_array.ndim > 1:
                shap_values_list = shap_values_array[0].tolist()
            else:
                shap_values_list = shap_values_array.tolist()
            shap_values_dict = {}
            for col, val in zip(required_cols, shap_values_list):
                if isinstance(val, list) and len(val) == 1:
                    shap_values_dict[col] = val[0]
                else:
                    shap_values_dict[col] = val
        except Exception as e:
            print(f"SHAP explanation failed: {e}")

    text_summary = generate_text_explanation(shap_values_dict)

    return {
        "fraud_probability": probability,
        "is_fraud": is_fraud,
        "explanation_summary": text_summary,
        "feature_contributions": shap_values_dict
    }

# --- Endpoint to list available models from the registry ---
@app.get("/api/models/available")
def get_available_models():
    """
    Queries the MLflow Model Registry and returns a list of ALL available versions.
    """
    try:
        client = MlflowClient(tracking_uri=MLFLOW_TRACKING_URI)
        filter_string = f"name='{REGISTERED_MODEL_NAME}'"
        versions = client.search_model_versions(filter_string)
        model_list = []
        for v in versions:
            run_info = client.get_run(v.run_id)
            metrics = run_info.data.metrics
            model_list.append({
                "version": v.version, "stage": v.current_stage,
                "created_at": v.creation_timestamp, "run_id": v.run_id,
                "accuracy": metrics.get("aggregated_accuracy"), "loss": metrics.get("aggregated_loss"),
            })
        model_list.sort(key=lambda x: int(x["version"]), reverse=True)
        return model_list
    except Exception as e:
        return {"error": f"Could not fetch models from MLflow registry: {e}"}

# --- Helper function for dynamic model loading ---
@lru_cache(maxsize=10)
def load_model_from_registry(version_or_alias: str):
    """Loads a specific model version from the MLflow registry."""
    if version_or_alias.isdigit():
        model_uri = f"models:/{REGISTERED_MODEL_NAME}/{version_or_alias}"
    else:
        model_uri = f"models:/{REGISTERED_MODEL_NAME}@{version_or_alias}"
        
    print(f"Loading dynamic model from MLflow registry: {model_uri}")
    model = mlflow.pytorch.load_model(model_uri)
    model.eval()
    return model

# --- Endpoint for dynamic predictions ---
@app.post("/predict/dynamic")
def predict_fraud_dynamic(request: PredictionRequest):
    """Predicts fraud using a user-specified model version."""
    try:
        dynamic_model = load_model_from_registry(version=request.model_version)
        transaction_dict = request.transaction.model_dump()
        df = pd.DataFrame([transaction_dict])
        scaler = StandardScaler()
        if 'Amount' in df.columns: df['Amount'] = scaler.fit_transform(df[['Amount']])
        if 'Time' in df.columns: df['Time'] = scaler.fit_transform(df[['Time']])
        required_cols = [f'V{i}' for i in range(1, 29)] + ['Time', 'Amount']
        df = df[required_cols]
        X = torch.tensor(df.values, dtype=torch.float32)
        with torch.no_grad():
            logits = dynamic_model(X)
            probability = torch.sigmoid(logits).item()
        is_fraud = bool(probability > 0.5)
        return {"model_version_used": request.model_version, "fraud_probability": probability, "is_fraud": is_fraud}
    except Exception as e:
        return {"error": f"An error occurred: {e}"}

# --- Endpoints for Data Upload and Training Initiation ---
@app.post("/api/node/{node_id}/data")
async def upload_training_data(node_id: str, file: UploadFile = File(...)):
    data_dir = os.path.join("data", "uploads")
    os.makedirs(data_dir, exist_ok=True)
    file_path = os.path.join(data_dir, f"bank_{node_id}_uploaded.csv")
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        return {"message": "Data uploaded successfully"}
    except Exception as e:
        return {"error": f"Could not save file: {e}"}

@app.post("/api/training/start_client/{node_id}")
def start_client_process(node_id: str):
    python_executable = sys.executable
    client_script_path = os.path.join("federated", "client_node.py")
    command = [python_executable, client_script_path, f"--bank_id={node_id.lower()}"]
    try:
        subprocess.Popen(command)
        return {"message": f"Client process for node '{node_id}' initiated."}
    except Exception as e:
        return {"error": f"Failed to start client process: {e}"}

# --- Other Endpoints ---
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

@app.websocket("/ws/transactions")
async def stream_transactions(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket client connected.")
    try:
        df_stream = pd.read_csv(STREAM_DATA_PATH)
        for _, row in df_stream.iterrows():
            transaction_data = row.to_dict()
            
            # --- NECESSARY CHANGE: Add scaling to the stream ---
            df = pd.DataFrame([transaction_data])
            scaler = StandardScaler()
            if 'Amount' in df.columns:
                df['Amount'] = scaler.fit_transform(df[['Amount']])
            if 'Time' in df.columns:
                df['Time'] = scaler.fit_transform(df[['Time']])
            
            # This now calls run_prediction on the scaled data dictionary
            prediction_result = run_prediction(df.iloc[0].to_dict())
            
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
