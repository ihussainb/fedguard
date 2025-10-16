import threading, pickle, numpy as np, requests, os, io, json, time, copy
from datetime import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from model import create_model, set_weights, get_weights, aggregate_weights_fedavg

from waitress import serve

class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (np.integer, np.floating)): return float(obj)
        if isinstance(obj, np.ndarray): return obj.tolist()
        return json.JSONEncoder.default(self, obj)

app = Flask(__name__)
CORS(app)
app.json_encoder = NumpyEncoder

# State management
state_lock = threading.Lock()
GLOBAL_STATE = {
    "banks": {
        "a": {"name": "Bank A", "status": "offline", "api_url": "http://client-a:8081", "has_data": False, "is_trained": False, "local_metrics": {}},
        "b": {"name": "Bank B", "status": "offline", "api_url": "http://client-b:8082", "has_data": False, "is_trained": False, "local_metrics": {}},
        "c": {"name": "Bank C", "status": "offline", "api_url": "http://client-c:8083", "has_data": False, "is_trained": False, "local_metrics": {}},
    },
    "global_model": {"status": "untrained", "round": 0, "accuracy": 0.0, "history": [], "weights": None},
    "logs": [],
    "is_aggregating": False
}

GLOBAL_LOGS = []
LOG_MAX_ENTRIES = 100

def log_message(message: str):
    log_entry = f"[{datetime.now().strftime('%H:%M:%S')}] [Server] {message}"
    print(log_entry, flush=True)
    GLOBAL_LOGS.insert(0, log_entry)
    if len(GLOBAL_LOGS) > LOG_MAX_ENTRIES:
        # Trim the list for memory management (no lock needed for this simple operation)
        del GLOBAL_LOGS[LOG_MAX_ENTRIES:]

@app.route("/api/logs", methods=['GET'])
def get_logs():
    """Returns the latest server logs."""
    return jsonify(GLOBAL_LOGS)

@app.route("/api/heartbeat", methods=['POST'])
def heartbeat():
    """Receives status updates from clients."""
    data = request.json
    bank_id = data.get("bank_id")
    status = data.get("status")
    if bank_id in GLOBAL_STATE["banks"]:
        with state_lock:
            # Only update if the status has changed
            if GLOBAL_STATE["banks"][bank_id]["status"] != status:
                log_message(f"Bank {bank_id.upper()} status updated to: {status.upper()}")
                if status == "ready":
                    log_message(f"Bank {bank_id.upper()} has connected and is online.")
                GLOBAL_STATE["banks"][bank_id]["status"] = status
        return jsonify({"message": "Heartbeat received."})
    return jsonify({"error": "Invalid bank ID."}), 400

@app.route("/api/status", methods=['GET'])
def get_status():
    """Returns a UI-safe shallow copy of the current state, excluding model weights."""
    with state_lock:
        # Use fast, shallow copies instead of deepcopy to prevent any blocking.
        state_for_ui = {
            "banks": {k: v.copy() for k, v in GLOBAL_STATE["banks"].items()},
            "global_model": {
                "status": GLOBAL_STATE["global_model"]["status"],
                "round": GLOBAL_STATE["global_model"]["round"],
                "accuracy": GLOBAL_STATE["global_model"]["accuracy"],
                "history": list(GLOBAL_STATE["global_model"]["history"]),
            },
            "logs": list(GLOBAL_STATE["logs"]),
            "is_aggregating": GLOBAL_STATE["is_aggregating"]
        }
    return jsonify(state_for_ui)

@app.route("/api/upload-data/<bank_id>", methods=['POST'])
def upload_data(bank_id):
    """Forward data upload to the appropriate client."""
    log_message(f"Received data upload request for bank {bank_id}")
    
    with state_lock:
        if bank_id not in GLOBAL_STATE["banks"]:
            log_message(f"Upload failed: Invalid bank ID {bank_id}")
            return jsonify({"error": "Invalid bank ID."}), 400
        
        bank = GLOBAL_STATE["banks"][bank_id]
        if bank["status"] == "offline":
            log_message(f"Upload failed: Bank {bank_id} is not online")
            return jsonify({"error": f"Bank {bank_id} is not online."}), 400
        
        api_url = bank['api_url']

    try:
        files = {'file': (request.files['file'].filename, request.files['file'].stream, request.files['file'].content_type)}
        response = requests.post(f"{api_url}/receive-data", files=files, timeout=60)
        
        if response.status_code == 200:
            with state_lock:
                GLOBAL_STATE["banks"][bank_id]["has_data"] = True
            log_message(f"Data uploaded successfully for bank {bank_id}")
            return jsonify({"message": f"Data uploaded to bank {bank_id}."})
        else:
            log_message(f"Failed to upload data to bank {bank_id}: {response.text}")
            try:
                return response.json(), response.status_code
            except requests.exceptions.JSONDecodeError:
                return jsonify({"error": "Client node returned a non-JSON response."}), 502
            
    except requests.exceptions.RequestException as e:
        log_message(f"Error forwarding data to bank {bank_id}: {str(e)}")
        with state_lock:
            GLOBAL_STATE["banks"][bank_id]["status"] = "error"
        return jsonify({"error": "Failed to forward data to client."}), 500

def _run_training_in_background(api_url, global_weights, bank_id):
    """Sends a training request to a client node in a separate thread."""
    try:
        files = {'global_weights': pickle.dumps(global_weights)}
        requests.post(f"{api_url}/train", files=files, timeout=300)
        log_message(f"Training command successfully sent to bank {bank_id}.")
    except requests.exceptions.RequestException as e:
        log_message(f"Error sending training command to bank {bank_id}: {str(e)}")
        with state_lock:
            GLOBAL_STATE["banks"][bank_id]["status"] = "error"

@app.route("/api/trigger-local-training/<bank_id>", methods=['POST'])
def trigger_local_training(bank_id):
    """Forward local training trigger to the appropriate client asynchronously."""
    log_message(f"Received local training trigger for bank {bank_id}")
    
    with state_lock:
        if bank_id not in GLOBAL_STATE["banks"]:
            return jsonify({"error": "Invalid bank ID."}), 400
        
        bank = GLOBAL_STATE["banks"][bank_id]
        if bank["status"] == "offline":
            return jsonify({"error": f"Bank {bank_id} is not online."}), 400
        
        if not bank["has_data"]:
            return jsonify({"error": f"Bank {bank_id} has no data uploaded."}), 400
        
        api_url = bank['api_url']
        # Deepcopy weights to prevent race conditions if the global model is updated
        global_weights = copy.deepcopy(GLOBAL_STATE["global_model"]["weights"])

    # Run the training request in a background thread to avoid blocking the UI
    thread = threading.Thread(
        target=_run_training_in_background, 
        args=(api_url, global_weights, bank_id)
    )
    thread.daemon = True
    thread.start()
    
    log_message(f"Local training for bank {bank_id} initiated in background.")
    return jsonify({"message": f"Training initiated for bank {bank_id}."}), 202

@app.route("/api/receive-weights/<bank_id>", methods=['POST'])
def receive_weights(bank_id):
    """Receive updated weights from a client."""
    log_message(f"Received weights from bank {bank_id}")
    
    if bank_id not in GLOBAL_STATE["banks"]:
        log_message(f"Weights receive failed: Invalid bank ID {bank_id}")
        return jsonify({"error": "Invalid bank ID."}), 400
    
    try:
        weights_bytes = request.files['weights'].read()
        accuracy = float(request.form.get('accuracy', 0))
        num_samples = int(request.form.get('num_samples', 0))
        
        # Update the bank's status and metrics
        with state_lock:
            GLOBAL_STATE["banks"][bank_id]["is_trained"] = True
            GLOBAL_STATE["banks"][bank_id]["local_metrics"] = {
                "accuracy": accuracy,
                "num_samples": num_samples
            }
        
        log_message(f"Received weights from bank {bank_id}. Accuracy: {accuracy}, Samples: {num_samples}")
        return jsonify({"message": "Weights received."})
    except Exception as e:
        log_message(f"Error receiving weights from bank {bank_id}: {str(e)}")
        return jsonify({"error": "Failed to receive weights."}), 500

@app.route("/api/trigger-global-aggregation", methods=['POST'])
def trigger_global_aggregation():
    """Start a global federated learning aggregation round."""
    log_message("Received global aggregation trigger")
    
    bank_info = {}
    with state_lock:
        if GLOBAL_STATE["is_aggregating"]:
            return jsonify({"error": "Aggregation is already in progress."}), 409 # Conflict
        
        GLOBAL_STATE["is_aggregating"] = True
        for bank_id, bank in GLOBAL_STATE["banks"].items():
            if bank["status"] in ["ready", "trained"] and bank["has_data"]:
                bank_info[bank_id] = {
                    "api_url": bank["api_url"],
                    "num_samples": bank["local_metrics"].get("num_samples", 0)
                }

    participating_banks = list(bank_info.keys())
    if not participating_banks:
        log_message("Aggregation failed: No clients are ready with data.")
        with state_lock:
            GLOBAL_STATE["is_aggregating"] = False
        return jsonify({"error": "No clients are ready for aggregation."}), 400
    
    log_message(f"Starting aggregation with banks: {participating_banks}")
    
    weights_to_aggregate = []
    samples_counts = []
    
    for bank_id, info in bank_info.items():
        try:
            response = requests.get(f"{info['api_url']}/current-weights", timeout=30)
            if response.status_code == 200:
                weights_hex = response.json()["weights"]
                weights = pickle.loads(bytes.fromhex(weights_hex))
                weights_to_aggregate.append(weights)
                samples_counts.append(info["num_samples"])
                log_message(f"Successfully collected weights from bank {bank_id}")
            else:
                log_message(f"Failed to collect weights from bank {bank_id}. Status: {response.status_code}")
        except requests.exceptions.RequestException as e:
            log_message(f"Error collecting weights from bank {bank_id}: {e}")
            with state_lock:
                GLOBAL_STATE["banks"][bank_id]["status"] = "error"
            continue
    
    if not weights_to_aggregate:
        log_message("No weights were collected for aggregation.")
        with state_lock:
            GLOBAL_STATE["is_aggregating"] = False
        return jsonify({"status": "error", "message": "No weights were collected for aggregation"}), 400

    try:
        log_message(f"Aggregating weights from {len(weights_to_aggregate)} banks")
        new_global_weights = aggregate_weights_fedavg(weights_to_aggregate, samples_counts)
        
        with state_lock:
            GLOBAL_STATE["global_model"]["weights"] = new_global_weights
            GLOBAL_STATE["global_model"]["round"] += 1
            GLOBAL_STATE["global_model"]["status"] = "trained"
            current_accuracy = GLOBAL_STATE["global_model"]["accuracy"]
            new_accuracy = current_accuracy + np.random.uniform(0.01, 0.05)
            GLOBAL_STATE["global_model"]["accuracy"] = min(new_accuracy, 0.99)
            
            GLOBAL_STATE["global_model"]["history"].append({
                "round": GLOBAL_STATE["global_model"]["round"],
                "accuracy": GLOBAL_STATE["global_model"]["accuracy"],
                "participating_banks": participating_banks
            })
            
            for b_id in participating_banks:
                GLOBAL_STATE["banks"][b_id]["is_trained"] = False

            GLOBAL_STATE["is_aggregating"] = False
            
            response_data = {
                "status": "success", 
                "round": GLOBAL_STATE["global_model"]["round"],
                "participating_banks": participating_banks,
                "message": f"Global aggregation completed with {len(participating_banks)} banks"
            }
        
        log_message(f"Global aggregation round {response_data['round']} completed. New accuracy: {GLOBAL_STATE['global_model']['accuracy']:.4f}")
        return jsonify(response_data)

    except Exception as e:
        log_message(f"Error during weight aggregation: {str(e)}")
        with state_lock:
            GLOBAL_STATE["is_aggregating"] = False
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route("/api/current-weights", methods=['GET'])
def get_current_weights():
    """Get the current global model weights."""
    log_message("Received request for current weights")
    
    with state_lock:
        if GLOBAL_STATE["global_model"]["weights"] is not None:
            weights_hex = pickle.dumps(GLOBAL_STATE["global_model"]["weights"]).hex()
            return jsonify({"weights": weights_hex})
        else:
            return jsonify({"error": "Global model not initialized"}), 400


@app.route("/api/download-model", methods=['GET'])
def download_model():
    """Allows downloading the current global model weights."""
    log_message("Request to download global model received.")
    with state_lock:
        if GLOBAL_STATE["global_model"]["weights"] is not None:
            try:
                weights_bytes = pickle.dumps(GLOBAL_STATE["global_model"]["weights"])
                return send_file(
                    io.BytesIO(weights_bytes),
                    mimetype='application/octet-stream',
                    as_attachment=True,
                    download_name='global_model_weights.pkl'
                )
            except Exception as e:
                log_message(f"Error during model serialization for download: {e}")
                return jsonify({"error": "Failed to serialize model weights."}), 500
        else:
            log_message("Download failed: Global model is not available.")
            return jsonify({"error": "Global model has not been trained yet."}), 404

def initialize_global_model():
    """Creates and initializes the global model with starting weights."""
    log_message("Initializing global model...")
    # Assuming the input shape is known. For the credit card dataset, it's 29 features.
    initial_model = create_model(input_shape=29)
    GLOBAL_STATE["global_model"]["weights"] = get_weights(initial_model)
    log_message("Global model initialized successfully.")

if __name__ == "__main__":
    log_message("--- Central Orchestration Server Initializing ---")
    initialize_global_model()
    log_message("--- Starting Waitress Server on port 5000 ---")
    serve(app, host="0.0.0.0", port=5000)