# backend/model.py
import tensorflow as tf
from tensorflow.python import keras # Explicit Keras import
from typing import List
import numpy as np
import pickle

def create_model(input_shape: int):
    """Creates the standard MLP model for binary classification."""
    model = keras.models.Sequential([
        keras.layers.Input(shape=(input_shape,)),
        keras.layers.Dense(64, activation='relu', name='dense_1'),
        keras.layers.Dropout(0.5),
        keras.layers.Dense(32, activation='relu', name='dense_2'),
        keras.layers.Dropout(0.5),
        keras.layers.Dense(1, activation='sigmoid', name='output')
    ])
    model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])
    return model

def set_weights(model: keras.Model, weights: List[np.ndarray]) -> None: # CHANGED: Replaced tf.keras.Model
    """Sets the weights of a Keras model."""
    model.set_weights(weights)

def get_weights(model: keras.Model) -> List[np.ndarray]: # CHANGED: Replaced tf.keras.Model
    """Gets the weights of a Keras model."""
    return model.get_weights()

def aggregate_weights_fedavg(weights_list: List[List[np.ndarray]], num_samples_list: List[int]) -> List[np.ndarray]:
    """
    Performs Federated Averaging (FedAvg) on a list of client weights,
    weighted by the number of samples each client trained on.
    """
    if not weights_list or not num_samples_list:
        return []
    
    total_samples = sum(num_samples_list)
    if total_samples == 0:
        # Fallback if no samples, though this shouldn't happen in a valid scenario
        return weights_list[0] if weights_list else []

    avg_weights = []
    num_layers = len(weights_list[0])
    
    for i in range(num_layers):
        layer_weights = [client_weights[i] for client_weights in weights_list]
        
        # Calculate weighted average for the current layer
        weighted_sum_layer = np.sum([layer_weights[j] * (num_samples_list[j] / total_samples) 
                                     for j in range(len(layer_weights))], axis=0)
        avg_weights.append(weighted_sum_layer)
        
    return avg_weights