# backend/utils.py
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import numpy as np
import io
import pickle
from typing import List

def load_data_from_bytes(data_bytes: bytes):
    """
    Loads and preprocesses CSV data provided as bytes (from a file upload).
    Returns preprocessed data (X_train, y_train), (X_test, y_test) and feature names.
    """
    try:
        df = pd.read_csv(io.BytesIO(data_bytes))
    except Exception as e:
        print(f"Error reading CSV data: {e}")
        return None, None, None

    if 'Time' in df.columns:
        df = df.drop('Time', axis=1)
    
    if 'Class' not in df.columns:
        print("Error: 'Class' column not found in dataset.")
        return None, None, None

    if 'Amount' in df.columns:
        scaler = StandardScaler()
        df['Amount'] = scaler.fit_transform(df['Amount'].values.reshape(-1, 1))

    feature_names = df.drop('Class', axis=1).columns.tolist()
    X = df.drop('Class', axis=1).values
    y = df['Class'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    X_train = X_train.astype(np.float32)
    X_test = X_test.astype(np.float32)
    y_train = y_train.astype(np.float32)
    y_test = y_test.astype(np.float32)

    return (X_train, y_train), (X_test, y_test), feature_names

def weights_to_bytes(weights: List[np.ndarray]) -> bytes:
    """Converts a list of numpy arrays (weights) to a byte string."""
    return pickle.dumps(weights)

def bytes_to_weights(data: bytes) -> List[np.ndarray]:
    """Converts a byte string back to a list of numpy arrays (weights)."""
    return pickle.loads(data)