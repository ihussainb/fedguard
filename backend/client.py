import argparse, os, requests, pickle, threading, time
from flask import Flask, request, jsonify
from waitress import serve
from model import create_model, set_weights, get_weights, train, evaluate
from utils import load_data_from_bytes, weights_to_bytes

app = Flask(__name__)
CLIENT_STATE = {
    "bank_id": None, "server_url": None, "model": None,
    "x_train": None, "y_train": None, "x_test": None, "y_test": None,
    "status": "ready", "num_samples": 0
}

@app.route("/receive-data", methods=['POST'])
def receive_data():
    file = request.files['file']
    (X_train, Y_train), (X_test, Y_test), _ = load_data_from_bytes(file.read())
    if X_train is None:
        CLIENT_STATE["status"] = "error_data"
        return jsonify({"error": "Data validation failed."}), 400
    CLIENT_STATE["model"] = create_model(X_train.shape[1])
    CLIENT_STATE["x_train"], CLIENT_STATE["y_train"] = X_train, Y_train
    CLIENT_STATE["x_test"], CLIENT_STATE["y_test"] = X_test, Y_test
    CLIENT_STATE["num_samples"] = len(X_train)
    CLIENT_STATE["status"] = "ready"
    print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Data loaded. Status: ready.")
    return jsonify({"message": "Data received."})

@app.route("/train", methods=['POST'])
def train_local_model():
    if CLIENT_STATE["model"] is None: return jsonify({"error": "Model not initialized."}), 400

    # Re-initialize the model to ensure a fresh start for each training round
    CLIENT_STATE["model"] = create_model(CLIENT_STATE["x_train"].shape[1])

    CLIENT_STATE["status"] = "training"
    print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Received training command.")
    global_weights = pickle.loads(request.files['global_weights'].read())
    set_weights(CLIENT_STATE["model"], global_weights)
    
    train(CLIENT_STATE["model"], CLIENT_STATE["x_train"], CLIENT_STATE["y_train"], epochs=1, batch_size=32)
    loss, accuracy = evaluate(CLIENT_STATE["model"], CLIENT_STATE["x_test"], CLIENT_STATE["y_test"])
    
    try:
        files = {'weights': weights_to_bytes(get_weights(CLIENT_STATE["model"]))}
        payload = {'accuracy': accuracy, 'num_samples': CLIENT_STATE["num_samples"]}
        requests.post(f"{CLIENT_STATE['server_url']}/api/receive-weights/{CLIENT_STATE['bank_id']}", files=files, data=payload)
        CLIENT_STATE["status"] = "trained"
        print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Training complete. Sent weights.")
        return jsonify({"message": "Training complete."})
    except requests.exceptions.RequestException as e:
        CLIENT_STATE["status"] = "error_connection"
        print(f"ERROR: Could not send weights to server: {e}")
        return jsonify({"error": "Failed to send weights."}), 500

@app.route("/status", methods=['GET'])
def status(): return jsonify({"status": CLIENT_STATE["status"]}), 200

@app.route("/evaluate", methods=['POST'])
def evaluate_model():
    if CLIENT_STATE["model"] is None:
        return jsonify({"error": "Model not initialized."}), 400
    
    try:
        weights = pickle.loads(request.files['weights'].read())
        set_weights(CLIENT_STATE["model"], weights)
        _, accuracy = evaluate(CLIENT_STATE["model"], CLIENT_STATE["x_test"], CLIENT_STATE["y_test"])
        return jsonify({"accuracy": accuracy})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/current-weights", methods=['GET'])
def get_current_weights():
    if CLIENT_STATE["model"] is None:
        return jsonify({"error": "Model not initialized."}), 400
    
    try:
        weights = get_weights(CLIENT_STATE["model"])
        weights_hex = pickle.dumps(weights).hex()
        return jsonify({"weights": weights_hex})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def register_thread():
    """Periodically tries to register with the server until successful."""
    while True:
        try:
            payload = {"bank_id": CLIENT_STATE["bank_id"]}
            print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Attempting registration to {CLIENT_STATE['server_url']}/api/register with payload={payload}")
            # Use a longer timeout to tolerate transient slowness in the server
            # During startup, the server might be busy processing other requests
            response = requests.post(f"{CLIENT_STATE['server_url']}/api/register", json=payload, timeout=10)
            print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Registration response: {response.status_code} {response.text}")
            if response.status_code == 200:
                print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Registered with server successfully.")
                break  # Exit the loop and thread on successful registration
        except requests.exceptions.RequestException as e:
            # Server is not ready yet or network error; log and retry
            print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Registration attempt failed: {e}. Will retry in 3s")
        except Exception as e:
            # Handle other unexpected exceptions
            print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Unexpected error during registration: {e}. Will retry in 3s")
        time.sleep(3)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--bank-id", type=str, required=True)
    parser.add_argument("--server-url", type=str, required=True)
    args = parser.parse_args()
    CLIENT_STATE["bank_id"], CLIENT_STATE["server_url"] = args.bank_id, args.server_url
    
    # Show startup information for debugging
    print(f"--- Client Worker for Bank {args.bank_id.upper()} starting on port {args.port} with Waitress ---")
    print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Server URL: {CLIENT_STATE['server_url']}")
    threading.Thread(target=register_thread, daemon=True).start()
    
    serve(app, host="0.0.0.0", port=args.port)