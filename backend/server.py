"""
Clean, authoritative central server for federated orchestration.

This file intentionally contains a single, canonical implementation.
It exposes `app` at module level so a production server like Waitress 
can import `server:app` in a docker-compose environment.
"""

import threading
import pickle
import time
from datetime import datetime
from typing import Dict, Any

import numpy as np
import requests
from flask import Flask, request, jsonify
from mlflow.tracking import MlflowClient
from flask_cors import CORS
import mlflow
import mlflow.pytorch

from model import create_model, get_weights, set_weights, aggregate_weights_fedavg
from utils import weights_to_bytes


# Initialize Flask App
app = Flask(__name__)
CORS(app)

# Thread-safe lock for accessing the global state
state_lock = threading.RLock()

# In-memory database for the application state
GLOBAL_STATE: Dict[str, Any] = {
    "banks": {
        "a": {"name": "Bank A", "status": "offline", "has_data": False, "is_trained": False, "local_metrics": {}},
        "b": {"name": "Bank B", "status": "offline", "has_data": False, "is_trained": False, "local_metrics": {}},
        "c": {"name": "Bank C", "status": "offline", "has_data": False, "is_trained": False, "local_metrics": {}},
    },
    "global_model": {"status": "untrained", "round": 0, "accuracy": 0.0, "history": [], "weights": None},
    "logs": [],
}


def log_message(message: str) -> None:
    """Creates a timestamped log entry and adds it to the global state."""
    entry = f"[{datetime.now().strftime('%H:%M:%S')}] [Server] {message}"
    print(entry, flush=True)
    with state_lock:
        GLOBAL_STATE["logs"].insert(0, entry)


# Best-effort attempt to initialize the global model weights at startup
try:
    GLOBAL_STATE["global_model"]["weights"] = get_weights(create_model(input_shape=29))
    log_message("Global model weights initialized successfully at startup.")
except Exception as e:
    log_message(f"WARN: Initializing global model weights failed at startup: {e}")


@app.route("/api/health", methods=["GET"])
def health_check():
    """Endpoint to confirm the server is running."""
    return jsonify({"status": "healthy"}), 200


@app.route("/api/register", methods=["POST"])
def register_client():
    """Endpoint for a client (bank) to register itself with the server."""
    data = request.get_json(silent=True) or {}
    bank_id = data.get("bank_id")
    if not bank_id or bank_id not in GLOBAL_STATE["banks"]:
        return jsonify({"error": "Invalid bank_id"}), 400
    with state_lock:
        GLOBAL_STATE["banks"][bank_id]["status"] = "online"
    log_message(f"Bank {bank_id.upper()} registered.")
    return jsonify({"message": "ok"}), 200


@app.route("/api/status", methods=["GET"])
def get_status():
    """Return a JSON-serializable, UI-safe snapshot of the server state.

    This function intentionally excludes or converts any non-serializable
    objects (for example numpy arrays stored under `weights`). It returns
    only primitives (str/int/float/bool/lists/dicts) that the frontend can
    safely consume.
    """
    with state_lock:
        banks_ui = {}
        for bank_id, b in GLOBAL_STATE.get("banks", {}).items():
            lm = b.get("local_metrics") or {}
            banks_ui[bank_id] = {
                "name": b.get("name"),
                "status": b.get("status"),
                "has_data": bool(b.get("has_data", False)),
                "is_trained": bool(b.get("is_trained", False)),
                "local_metrics": {
                    "accuracy": None if lm.get("accuracy") is None else float(lm.get("accuracy", 0.0)),
                    "num_samples": int(lm.get("num_samples", 0)),
                },
            }

        gm = GLOBAL_STATE.get("global_model", {})
        global_model_ui = {
            "status": gm.get("status"),
            "round": int(gm.get("round", 0)),
            "accuracy": None if gm.get("accuracy") is None else float(gm.get("accuracy", 0.0)),
            "history": gm.get("history", []),
        }

        state = {"banks": banks_ui, "global_model": global_model_ui, "logs": GLOBAL_STATE.get("logs", [])[:50]}

    return jsonify(state)


@app.route("/api/logs", methods=["GET"])
def get_logs():
    """Returns the 100 most recent log entries."""
    with state_lock:
        return jsonify(GLOBAL_STATE["logs"][:100])


@app.route("/api/upload-data/<bank_id>", methods=["POST"])
def upload_data(bank_id):
    """Receives data from the UI and forwards it to the specified client."""
    file = request.files.get("file")
    if not file:
        return jsonify({"error": "No file provided"}), 400
    
    client_port = 8081 + (ord(bank_id) - ord("a"))
    client_url = f"http://client-{bank_id}:{client_port}"
    
    try:
        files = {"file": (file.filename, file.stream, file.content_type)}
        # Increased timeout to prevent errors with large files or slow clients
        requests.post(f"{client_url}/receive-data", files=files, timeout=120)
        with state_lock:
            GLOBAL_STATE["banks"][bank_id].update({"has_data": True, "status": "ready"})
        log_message(f"Forwarded data to {bank_id.upper()}")
        return jsonify({"message": "Data forwarded successfully"})
    except Exception as e:
        log_message(f"ERROR: Failed to forward data to {bank_id.upper()}: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/receive-weights/<bank_id>", methods=["POST"])
def receive_weights(bank_id):
    """Endpoint for clients to submit their trained model weights."""
    try:
        weights_bytes = request.files["weights"].read()
        accuracy = float(request.form.get("accuracy", 0.0))
        num_samples = int(request.form.get("num_samples", 0))
        
        with state_lock:
            GLOBAL_STATE["banks"][bank_id].update({
                "is_trained": True,
                "status": "trained",
                "local_metrics": {"accuracy": accuracy, "num_samples": num_samples},
                "weights": pickle.loads(weights_bytes),
            })
        log_message(f"Received weights from {bank_id.upper()} (Accuracy: {accuracy:.4f})")
        return jsonify({"message": "ok"})
    except Exception as e:
        log_message(f"ERROR: Could not receive weights from {bank_id.upper()}: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/trigger-local-training/<bank_id>", methods=["POST"])
def trigger_local_training(bank_id):
    """Triggers a single client to start training on its local data."""
    client_port = 8081 + (ord(bank_id) - ord("a"))
    client_url = f"http://client-{bank_id}:{client_port}"
    
    with state_lock:
        GLOBAL_STATE["banks"][bank_id]["status"] = "training"
        if GLOBAL_STATE["global_model"]["weights"] is None:
            return jsonify({"error": "Global model not initialized"}), 500
        global_weights_bytes = weights_to_bytes(GLOBAL_STATE["global_model"]["weights"])

    def _run_training():
        try:
            log_message(f"Sending training command to {bank_id.upper()}...")
            requests.post(f"{client_url}/train", files={"global_weights": global_weights_bytes}, timeout=120)
        except Exception as e:
            log_message(f"ERROR: trigger_local_training for {bank_id.upper()} failed: {e}")

    threading.Thread(target=_run_training, daemon=True).start()
    return jsonify({"message": "Training command sent"})


@app.route("/api/trigger-global-aggregation", methods=["POST"])
def trigger_global_aggregation():
    """Orchestrates a full round of federated learning."""
    log_message("Global aggregation triggered.")

    def _run_aggregation():
        # Step 1: Identify clients that are ready for training
        with state_lock:
            online_clients = {b: s for b, s in GLOBAL_STATE["banks"].items() if s.get("has_data")}
            if not online_clients:
                log_message("Aggregation cancelled: No clients are ready with data.")
                return
            
            if GLOBAL_STATE["global_model"]["weights"] is None:
                log_message("ERROR: Aggregation failed because global model is not initialized.")
                return
            global_weights_bytes = weights_to_bytes(GLOBAL_STATE["global_model"]["weights"])

        # Step 2: Send training command to all ready clients
        for bank_id in online_clients:
            try:
                client_port = 8081 + (ord(bank_id) - ord("a"))
                client_url = f"http://client-{bank_id}:{client_port}"
                requests.post(f"{client_url}/train", files={"global_weights": global_weights_bytes}, timeout=120)
                log_message(f"Sent training command to {bank_id.upper()}")
            except Exception as e:
                log_message(f"ERROR: Failed to send training command to {bank_id.upper()}: {e}")

        # Step 3: Wait for clients to finish training and send back weights
        timeout, interval, waited = 300, 2, 0
        while waited < timeout:
            with state_lock:
                trained_clients = {b: s for b, s in GLOBAL_STATE["banks"].items() if s.get("is_trained")}
            if len(trained_clients) >= len(online_clients):
                log_message("All clients have returned their weights.")
                break
            time.sleep(interval)
            waited += interval
        
        if not trained_clients:
            log_message("Aggregation failed: No clients returned weights within the timeout period.")
            return

        # Step 4: Aggregate the weights from clients that responded
        weights_list = [info["weights"] for info in trained_clients.values()]
        samples = [info["local_metrics"].get("num_samples", 0) for info in trained_clients.values()]
        aggregated_weights = aggregate_weights_fedavg(weights_list, samples)
        
        # Step 5: Update the global model with the new aggregated weights
        with state_lock:
            new_accuracy = float(np.mean([info["local_metrics"].get("accuracy", 0.0) for info in trained_clients.values()]))
            current_round = GLOBAL_STATE["global_model"]["round"] + 1
            GLOBAL_STATE["global_model"].update({
                "weights": aggregated_weights,
                "round": current_round,
                "accuracy": new_accuracy,
                "status": "trained",
            })
            GLOBAL_STATE["global_model"]["history"].append({"round": current_round, "accuracy": new_accuracy})
            # Reset client status for the next round
            for bank_id in trained_clients:
                GLOBAL_STATE["banks"][bank_id].update({"is_trained": False, "status": "ready", "weights": None})

            # MLflow logging - Placed here to have access to all necessary variables
            try:
                mlflow.set_experiment("Default Experiment")
                run_name = f"global_round_{current_round}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
                with mlflow.start_run(run_name=run_name) as run:
                    mlflow.log_param('num_clients', len(trained_clients))
                    mlflow.log_param('round', current_round)
                    mlflow.log_metric('aggregated_accuracy', new_accuracy, step=current_round)
                    
                    gm = create_model(input_shape=29)
                    set_weights(gm, aggregated_weights)
                    mlflow.pytorch.log_model(
                        pytorch_model=gm,
                        artifact_path=f"global_model_round_{current_round}"
                    )
                    log_message(f'MLflow logged aggregated model for round {current_round}')
            except Exception as e:
                log_message(f'MLflow logging error: {e}')

        log_message(f"Aggregation complete for round {current_round}. New Accuracy: {new_accuracy:.4f}")

    threading.Thread(target=_run_aggregation, daemon=True).start()
    return jsonify({"message": "Aggregation process started"})


@app.route('/api/mlflow/runs', methods=['GET'])
def get_mlflow_runs():
    """Endpoint to fetch formatted run data from MLflow."""
    try:
        mlflow.set_tracking_uri('file:./mlruns')
        client = MlflowClient()
        experiment = client.get_experiment_by_name("Default Experiment")
        if not experiment:
            return jsonify([]) # Return empty if experiment doesn't exist

        # Use the correct experiment ID to search for runs
        runs = client.search_runs(experiment_ids=[experiment.experiment_id], order_by=["start_time DESC"])

        run_data = []
        for run in runs:
            # Extracting metrics and params safely
            metrics = run.data.metrics
            params = run.data.params
            run_data.append({
                'run_id': run.info.run_id,
                'start_time': datetime.fromtimestamp(run.info.start_time / 1000).strftime('%Y-%m-%d %H:%M:%S'),
                'accuracy': metrics.get('aggregated_accuracy'),
                'round': params.get('round'),
                'num_clients': params.get('num_clients'),
            })
        return jsonify(run_data)
    except Exception as e:
        log_message(f"ERROR: Could not fetch MLflow runs: {e}")
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    log_message('Starting central server in development mode.')
    app.run(host='0.0.0.0', port=5000, use_reloader=False)