import argparse, os, requests, pickle, threading, time
from flask import Flask, request, jsonify
from waitress import serve
from model import create_model, set_weights, get_weights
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
    CLIENT_STATE["status"] = "training"
    print(f"[Client {CLIENT_STATE['bank_id'].upper()}] Received training command.")
    global_weights = pickle.loads(request.files['global_weights'].read())
    set_weights(CLIENT_STATE["model"], global_weights)
    
    CLIENT_STATE["model"].fit(CLIENT_STATE["x_train"], CLIENT_STATE["y_train"], epochs=3, batch_size=32, verbose=0)
    loss, accuracy = CLIENT_STATE["model"].evaluate(CLIENT_STATE["x_test"], CLIENT_STATE["y_test"], verbose=0)
    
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

@app.route("/current-weights", methods=['GET'])
def get_current_weights():
    """Return the current model weights."""
    if CLIENT_STATE["model"] is None:
        return jsonify({"error": "Model not initialized."}), 400
    
    try:
        weights = get_weights(CLIENT_STATE["model"])
        weights_hex = pickle.dumps(weights).hex()
        return jsonify({"weights": weights_hex})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def heartbeat_thread():
    """Periodically sends a status update to the server."""
    while True:
        try:
            payload = {"bank_id": CLIENT_STATE["bank_id"], "status": CLIENT_STATE["status"]}
            requests.post(f"{CLIENT_STATE['server_url']}/api/heartbeat", json=payload, timeout=2)
        except requests.exceptions.RequestException:
            # This is expected if the server is temporarily down
            pass
        time.sleep(5) # Send a heartbeat every 5 seconds

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--bank-id", type=str, required=True)
    parser.add_argument("--server-url", type=str, required=True)
    args = parser.parse_args()
    CLIENT_STATE["bank_id"], CLIENT_STATE["server_url"] = args.bank_id, args.server_url
    
    # Start the heartbeat thread
    threading.Thread(target=heartbeat_thread, daemon=True).start()
    
    print(f"--- Client Worker for Bank {args.bank_id.upper()} starting on port {args.port} with Waitress ---")
    serve(app, host="0.0.0.0", port=args.port)