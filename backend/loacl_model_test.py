import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
import joblib
import os

# Configuration
# Use os.path.join to construct paths robustly across OS
SCRIPT_DIR = os.path.dirname(__file__) # Get the directory where this script is located
DATA_PATH = os.path.join(SCRIPT_DIR, "data", "bank_a_data.csv")
MODEL_OUTPUT_PATH = os.path.join(SCRIPT_DIR, "models", "local_model_bank_a.pkl")

def train_and_test_local_model():
    print(f"--- Starting Local Model Training Test on {DATA_PATH} ---")

    # Ensure the models directory exists
    os.makedirs(os.path.dirname(MODEL_OUTPUT_PATH), exist_ok=True)

    # 1. Load Data
    try:
        df = pd.read_csv(DATA_PATH)
        print(f"Loaded {len(df)} rows from {DATA_PATH}")
    except FileNotFoundError:
        print(f"Error: {DATA_PATH} not found. Please ensure your data splitting script ran correctly.")
        print(f"Expected path: {os.path.abspath(DATA_PATH)}") # Add for better debugging info
        return

    X = df.drop('Class', axis=1)
    y = df['Class']

    # 2. Train Model
    print("Training Logistic Regression model...")
    model = LogisticRegression(max_iter=1000, solver='liblinear', class_weight='balanced', random_state=42)
    model.fit(X, y)
    print("Model training complete.")

    # 3. Save Model
    joblib.dump(model, MODEL_OUTPUT_PATH)
    print(f"Model saved to {MODEL_OUTPUT_PATH}")

    # 4. Make a Test Prediction (and demonstrate basic evaluation)
    if not X.empty:
        # Predict probabilities on the training data for demonstration
        y_pred = model.predict(X)
        y_prob = model.predict_proba(X)[:, 1]

        print("\n--- Model Performance on Training Data (for demonstration) ---")
        print(classification_report(y, y_pred))

        # Pick a sample transaction (e.g., the first one)
        sample_txn = X.iloc[0:1]
        sample_actual_class = y.iloc[0]
        sample_pred_prob = model.predict_proba(sample_txn)[:, 1][0]
        sample_pred_class = model.predict(sample_txn)[0]

        print(f"\n--- Sample Prediction Test ---")
        print(f"First transaction features: {sample_txn.to_dict('records')[0]}")
        print(f"Actual Class: {sample_actual_class}")
        print(f"Predicted Fraud Probability: {sample_pred_prob:.4f}")
        print(f"Predicted Class (Fraud if prob > 0.5): {sample_pred_class}")
    else:
        print("No data in X to make a sample prediction.")


    print("\n--- Local Model Training Test Complete ---")

if __name__ == "__main__":
    train_and_test_local_model()