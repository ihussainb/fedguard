from collections import OrderedDict
from typing import List, Tuple

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, TensorDataset

class FraudModel(nn.Module):
    """A PyTorch MLP model for binary classification."""
    def __init__(self, input_dim: int = 30):
        super(FraudModel, self).__init__()
        # Reduced capacity to encourage gradual learning in federated rounds
        # (smaller model makes the task harder and prevents instant overfitting)
        self.layer_1 = nn.Linear(input_dim, 8)
        self.dropout_1 = nn.Dropout(0.5)
        self.layer_2 = nn.Linear(8, 4)
        self.dropout_2 = nn.Dropout(0.5)
        self.output_layer = nn.Linear(4, 1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = F.relu(self.layer_1(x))
        x = self.dropout_1(x)
        x = F.relu(self.layer_2(x))
        x = self.dropout_2(x)
        x = self.output_layer(x)
        return x

def create_model(input_shape: int):
    return FraudModel(input_dim=input_shape)

def get_weights(model: torch.nn.Module) -> List[np.ndarray]:
    return [val.cpu().numpy() for _, val in model.state_dict().items()]

def set_weights(model: torch.nn.Module, weights: List[np.ndarray]) -> None:
    params_dict = zip(model.state_dict().keys(), weights)
    state_dict = OrderedDict({k: torch.from_numpy(v) for k, v in params_dict})
    model.load_state_dict(state_dict, strict=True)

def aggregate_weights_fedavg(weights_list: List[List[np.ndarray]], num_samples_list: List[int]) -> List[np.ndarray]:
    total_samples = sum(num_samples_list)
    sample_fractions = np.array(num_samples_list) / total_samples
    avg_weights = [np.zeros_like(layer) for layer in weights_list[0]]
    for i, client_weights in enumerate(weights_list):
        for j, layer_weights in enumerate(client_weights):
            avg_weights[j] += layer_weights * sample_fractions[i]
    return avg_weights

def train(model: torch.nn.Module, x_train: np.ndarray, y_train: np.ndarray, epochs: int, batch_size: int):
    criterion = torch.nn.BCEWithLogitsLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.0001)
    model.train()
    dataset = TensorDataset(torch.from_numpy(x_train), torch.from_numpy(y_train).unsqueeze(1))
    train_loader = DataLoader(dataset, batch_size=batch_size, shuffle=True)
    for epoch in range(epochs):
        for inputs, labels in train_loader:
            optimizer.zero_grad()
            outputs = model(inputs)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

def evaluate(model: torch.nn.Module, x_test: np.ndarray, y_test: np.ndarray) -> Tuple[float, float]:
    criterion = torch.nn.BCEWithLogitsLoss()
    model.eval()
    dataset = TensorDataset(torch.from_numpy(x_test), torch.from_numpy(y_test).unsqueeze(1))
    test_loader = DataLoader(dataset, batch_size=len(x_test))
    with torch.no_grad():
        for inputs, labels in test_loader:
            outputs = model(inputs)
            loss = criterion(outputs, labels).item()
            predicted = torch.sigmoid(outputs) > 0.5
            accuracy = (predicted == labels.bool()).sum().item() / len(labels)
    return loss, accuracy