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
    "is_aggregating": False,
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
                    "is_aggregating": GLOBAL_STATE.get("is_aggregating", False),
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



# --- THIS IS THE NEW, CRITICAL FUNCTION ---

@app.route("/api/trigger-full-round", methods=['POST'])

def trigger_full_round():

    log_message("Full Training Round triggered by Admin.")

    

    with state_lock:

        if GLOBAL_STATE.get("is_aggregating", False):

            return jsonify({"error": "A round is already in progress."}), 400

        GLOBAL_STATE["is_aggregating"] = True



    def full_round_task():

        try:

            # --- Part 1: Command All Ready Clients to Train ---

            with state_lock:

                ready_banks = [bank_id for bank_id, state in GLOBAL_STATE["banks"].items() if state["has_data"] and state["status"] not in ["offline", "training", "error"]]

                if len(ready_banks) < 2:

                    log_message(f"Round failed: Not enough clients are ready for training. Found {len(ready_banks)}.")

                    return

                

                log_message(f"Starting Round {GLOBAL_STATE['global_model']['round'] + 1}. Commanding banks: {ready_banks}")

                global_weights_bytes = weights_to_bytes(GLOBAL_STATE["global_model"]["weights"])



            threads = []

            for bank_id in ready_banks:

                with state_lock: GLOBAL_STATE["banks"][bank_id]["status"] = "training"

                

                def train_client(b_id, weights_bytes):

                    try:

                        client_port = 8081 + ord(b_id) - ord('a')

                        client_url = f"http://client-{b_id}:{client_port}"

                        files = {'global_weights': weights_bytes}

                        requests.post(f"{client_url}/train", files=files, timeout=60)

                    except Exception as e:

                        log_message(f"ERROR: Training command for Bank {b_id.upper()} failed: {e}")

                        with state_lock: GLOBAL_STATE["banks"][b_id]["status"] = "error"



                thread = threading.Thread(target=train_client, args=(bank_id, global_weights_bytes))

                threads.append(thread)

                thread.start()



            for t in threads:

                t.join()



            # --- Part 2: Wait for Clients to Finish (Polling) ---

            log_message("Waiting for clients to complete local training...")

            timeout = 60

            start_time = time.time()

            while time.time() - start_time < timeout:

                with state_lock:

                    trained_count = sum(1 for bank_id in ready_banks if GLOBAL_STATE["banks"][bank_id]["is_trained"])

                if trained_count == len(ready_banks):

                    log_message("All clients have completed training.")

                    break

                time.sleep(1)

            else:

                log_message("Round failed: Timed out waiting for clients to train.")

                return



            # --- Part 3: Aggregate Weights ---

            with state_lock:

                trained_banks_data = {b_id: GLOBAL_STATE["banks"][b_id] for b_id in ready_banks if GLOBAL_STATE["banks"][b_id]["is_trained"]}

                if len(trained_banks_data) < 2:

                    log_message(f"Aggregation failed: Only {len(trained_banks_data)} bank(s) completed training successfully.")

                    return



                weights_list = [info["weights"] for info in trained_banks_data.values()]

                num_samples_list = [info["local_metrics"]["num_samples"] for info in trained_banks_data.values()]

            

            log_message(f"Aggregating weights from {len(trained_banks_data)} banks...")

            avg_weights = aggregate_weights_fedavg(weights_list, num_samples_list)

            

            # --- Part 4: Evaluate the New Global Model ---

            log_message("Evaluating new global model on participating clients...")

            evaluation_accuracies = []

            for bank_id in trained_banks_data:

                try:

                    client_port = 8081 + ord(bank_id) - ord('a')

                    client_url = f"http://client-{bank_id}:{client_port}"

                    files = {'weights': weights_to_bytes(avg_weights)}

                    response = requests.post(f"{client_url}/evaluate", files=files, timeout=10)

                    if response.status_code == 200:

                        evaluation_accuracies.append(response.json()["accuracy"])

                except Exception as e:

                    log_message(f"ERROR: Failed to get evaluation from Bank {bank_id.upper()}: {e}")



            if not evaluation_accuracies:

                log_message("Evaluation failed: No clients returned results.")

                return

                

            new_global_accuracy = np.mean(evaluation_accuracies)



            # --- Part 5: Update Final State ---

            with state_lock:

                GLOBAL_STATE["global_model"].update({

                    "weights": avg_weights, "round": GLOBAL_STATE["global_model"]["round"] + 1,

                    "accuracy": new_global_accuracy, "status": "trained"

                })

                GLOBAL_STATE["global_model"]["history"].append({"round": GLOBAL_STATE["global_model"]["round"], "accuracy": new_global_accuracy})

                for bank_id in trained_banks_data:

                    GLOBAL_STATE["banks"][bank_id].update({"is_trained": False, "status": "ready"})

                

                log_message(f"Round {GLOBAL_STATE['global_model']['round']} complete. New Global Acc: {new_global_accuracy:.4f}")

        

        finally:

            with state_lock:

                GLOBAL_STATE["is_aggregating"] = False



    threading.Thread(target=full_round_task).start()

    return jsonify({"message": "Full training round initiated."})





@app.route("/api/debug/get-global-weights", methods=['GET'])
def get_global_weights_debug():
    """A temporary debugging endpoint to inspect the raw model weights."""
    with state_lock:
        weights = GLOBAL_STATE["global_model"]["weights"]
        if weights is None:
            return jsonify({"error": "Global model not initialized yet."})
        
        # Convert numpy arrays to lists for JSON serialization
        weights_as_lists = [w.tolist() for w in weights]
        return jsonify({"weights": weights_as_lists})


if __name__ == "__main__":
    log_message("--- Starting Central Server with Flask Dev Server (for debugging only) ---")
    # Run with better configuration for handling concurrent requests
    app.run(host="0.0.0.0", port=5000, use_reloader=False)

