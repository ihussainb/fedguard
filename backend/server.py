import threading, pickle, numpy as np, requests, os, io, json, time, copy
from datetime import datetime
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from model import create_model, get_weights, aggregate_weights_fedavg
from utils import weights_to_bytes

app = Flask(__name__)
CORS(app)
state_lock = threading.RLock()
GLOBAL_STATE = {
    "banks": {
        "a": {"name": "Bank A", "status": "offline", "has_data": False, "is_trained": False, "local_metrics": {}},
        "b": {"name": "Bank B", "status": "offline", "has_data": False, "is_trained": False, "local_metrics": {}},
        "c": {"name": "Bank C", "status": "offline", "has_data": False, "is_trained": False, "local_metrics": {}},
    },
    "global_model": {"status": "untrained", "round": 0, "accuracy": 0.0, "history": [], "weights": None},
    "logs": []
}

# Initialize the global model weights immediately
try:
    GLOBAL_STATE["global_model"]["weights"] = get_weights(create_model(input_shape=29))
except Exception as e:
    print(f"CRITICAL: Failed to initialize global model at startup: {e}", flush=True)
    # Exit if the model fails to initialize, as it's a critical component.
    exit(1)

def log_message(message: str):
    log_entry = f"[{datetime.now().strftime('%H:%M:%S')}] [Server] {message}"
    print(log_entry, flush=True)
    with state_lock: GLOBAL_STATE["logs"].insert(0, log_entry)

@app.route("/api/health", methods=['GET'])
def health_check():
    # The health check now implicitly confirms that the model is initialized.
    # If the app is running, the model should be initialized.
    return jsonify({"status": "healthy"}), 200

@app.route("/api/register", methods=['POST'])
def register_client():
    data = request.json
    bank_id = data.get("bank_id")
    if not bank_id or bank_id not in GLOBAL_STATE["banks"]:
        return jsonify({"error": "Invalid or missing bank ID."}), 400
    
    with state_lock:
        if GLOBAL_STATE["banks"][bank_id]["status"] == "offline":
            GLOBAL_STATE["banks"][bank_id]["status"] = "online"
            log_message(f"Bank {bank_id.upper()} has registered. Status: online.")
            return jsonify({"message": f"Bank {bank_id.upper()} registered successfully."}), 200
        else:
            log_message(f"Bank {bank_id.upper()} is already registered or in an unexpected state.")
            return jsonify({"message": "Already registered."}), 200

@app.route("/api/status", methods=['GET'])
def get_status():
    """Final, safest version of get_status. Manually builds a UI-safe dictionary."""
    """Returns the current state with error handling and debug output."""
    try:
        with state_lock:
            # Manually construct a safe dictionary for the UI
            ui_state = {
                "banks": {},
                "global_model": {
                    "status": GLOBAL_STATE["global_model"]["status"],
                    "round": GLOBAL_STATE["global_model"]["round"],
                    "accuracy": GLOBAL_STATE["global_model"]["accuracy"],
                    "history": GLOBAL_STATE["global_model"]["history"],
                },
                "logs": GLOBAL_STATE["logs"][:20] # Send only the last 20 logs
            }
            for bank_id, bank_data in GLOBAL_STATE["banks"].items():
                ui_state["banks"][bank_id] = {
                    "name": bank_data["name"],
                    "status": bank_data["status"],
                    "has_data": bank_data["has_data"],
                    "is_trained": bank_data["is_trained"],
                    "local_metrics": {
                        "accuracy": bank_data["local_metrics"].get("accuracy")
                    }
                }
            # Debug log
            print("[DEBUG] /api/status returning state:", ui_state)
            return jsonify(ui_state)
    except Exception as e:
        log_message(f"ERROR in /api/status: {e}")
        return jsonify({"error": str(e)}), 500

@app.route("/api/logs", methods=['GET'])
def get_logs():
    """Returns the last 50 log entries"""
    try:
        with state_lock:
            # Return the last 50 logs (or all if less than 50)
            logs = GLOBAL_STATE["logs"][:50]
            return jsonify(logs)
    except Exception as e:
        log_message(f"ERROR in /api/logs: {e}")
        return jsonify([]), 500

@app.route("/api/upload-data/<bank_id>", methods=['POST'])
def upload_data(bank_id):
    file = request.files.get('file')
    client_port = 8081 + ord(bank_id) - ord('a')
    client_url = f"http://client-{bank_id}:{client_port}"
    try:
        files = {'file': (file.filename, file.stream, file.content_type)}
        # Add timeout to avoid hanging if client is unresponsive
        requests.post(f"{client_url}/receive-data", files=files, timeout=10)
        with state_lock:
            GLOBAL_STATE["banks"][bank_id].update({"has_data": True, "status": "ready"})
        log_message(f"Data forwarded to Bank {bank_id.upper()}.")
        return jsonify({"message": "Data forwarded."})
    except Exception as e:
        log_message(f"ERROR: Failed to forward data to Bank {bank_id.upper()}: {e}")
        return jsonify({"error": str(e)}), 500

@app.route("/api/receive-weights/<bank_id>", methods=['POST'])
def receive_weights(bank_id):
    weights_bytes = request.files['weights'].read()
    accuracy = float(request.form.get('accuracy', 0.0))
    num_samples = int(request.form.get('num_samples', 0))
    with state_lock:
        GLOBAL_STATE["banks"][bank_id].update({
            "is_trained": True, "status": "trained",
            "local_metrics": {"accuracy": accuracy, "num_samples": num_samples},
            "weights": pickle.loads(weights_bytes)
        })
    log_message(f"Received weights from Bank {bank_id.upper()}.")
    return jsonify({"message": "Weights received."})

@app.route("/api/trigger-local-training/<bank_id>", methods=['POST'])
def trigger_local_training(bank_id):
    client_port = 8081 + ord(bank_id) - ord('a')
    client_url = f"http://client-{bank_id}:{client_port}"
    with state_lock:
        GLOBAL_STATE["banks"][bank_id]["status"] = "training"
        if GLOBAL_STATE["global_model"]["weights"] is None:
            log_message("Initializing global model for first training round...")
            GLOBAL_STATE["global_model"]["weights"] = get_weights(create_model(input_shape=29))
        global_weights_bytes = weights_to_bytes(GLOBAL_STATE["global_model"]["weights"])
    def task():
        try:
            files = {'global_weights': global_weights_bytes}
            requests.post(f"{client_url}/train", files=files)
        except Exception as e: log_message(f"ERROR: Training command for Bank {bank_id.upper()} failed: {e}")
    threading.Thread(target=task).start()
    return jsonify({"message": "Training command sent."})

@app.route("/api/trigger-global-aggregation", methods=['POST'])
def trigger_global_aggregation():
    log_message("Global Aggregation triggered.")
    def task():
        with state_lock:
            trained_banks = {b: s for b, s in GLOBAL_STATE["banks"].items() if s["is_trained"]}
        if len(trained_banks) < 2:
            log_message("Aggregation failed: Not enough trained banks.")
            return
        weights_list = [info["weights"] for info in trained_banks.values()]
        num_samples_list = [info["local_metrics"]["num_samples"] for info in trained_banks.values()]
        avg_weights = aggregate_weights_fedavg(weights_list, num_samples_list)
        with state_lock:
            new_accuracy = np.mean([info["local_metrics"]["accuracy"] for info in trained_banks.values()])
            GLOBAL_STATE["global_model"].update({"weights": avg_weights, "round": GLOBAL_STATE["global_model"]["round"] + 1, "accuracy": new_accuracy, "status": "trained"})
            GLOBAL_STATE["global_model"]["history"].append({"round": GLOBAL_STATE["global_model"]["round"], "accuracy": new_accuracy})
            for bank_id in trained_banks: GLOBAL_STATE["banks"][bank_id].update({"is_trained": False, "status": "ready", "weights": None})
            log_message(f"Aggregation Round {GLOBAL_STATE['global_model']['round']} complete. New Global Acc: {new_accuracy:.4f}")
    threading.Thread(target=task).start()
    return jsonify({"message": "Aggregation started."})

if __name__ == "__main__":
    log_message("--- Starting Central Server with Flask Dev Server (for debugging only) ---")
    # Run with better configuration for handling concurrent requests
    app.run(host="0.0.0.0", port=5000, use_reloader=False)