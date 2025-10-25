import torch
import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from starlette.websockets import WebSocketState
from pydantic import BaseModel
import asyncio
import os
import shap
import mlflow
from mlflow.tracking import MlflowClient
from mlflow.exceptions import MlflowException
from typing import Optional
from sklearn.preprocessing import StandardScaler

from models.model import FraudModel

# ... (Transaction and PredictionRequest models)

STREAM_DATA_PATH = os.path.join("..", "data", "stream_sample.csv")
MLFLOW_TRACKING_URI = "http://global-server:5001"
REGISTERED_MODEL_NAME = "federated-fraud-model"
MODEL_ALIAS = "Production"

app = FastAPI(title="Federated Fraud Detection API")
# ... (Middleware)

model = None
explainer = None

# THIS IS THE VERSION OF THE FUNCTION FROM THE "GOLDEN STATE"
# IT USES THE DEPRECATED "STAGES" API, WHICH IS THE BUG WE NEED TO FIX
def attempt_to_load_model():
    global model, explainer
    try:
        client = MlflowClient(tracking_uri=MLFLOW_TRACKING_URI)
        production_versions = client.get_latest_versions(REGISTERED_MODEL_NAME, stages=["Production"])
        if not production_versions:
            print("INFO: No model in 'Production' stage found yet.")
            model = None
            explainer = None
            return
        # ... (rest of the function that manually constructs the path and loads the model)
    except Exception as e:
        print(f"ERROR during model loading: {e}")
        model = None
        explainer = None

# ... (rest of the main.py file with all endpoints)
