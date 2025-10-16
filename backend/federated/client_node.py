import sys
import os

# Add the backend directory to sys.path to allow imports from models/
script_dir = os.path.dirname(__file__)
backend_dir = os.path.abspath(os.path.join(script_dir, '..')) # Go up one level from 'federated'
sys.path.append(backend_dir)

import flwr as fl
import torch
from torch.utils.data import DataLoader, TensorDataset
import pandas as pd
from collections import OrderedDict
import os
import argparse

from models.model import FraudModel

# --- Helper functions (get_parameters, set_parameters) remain the same ---
def get_parameters(model):
    return [val.cpu().numpy() for _, val in model.state_dict().items()]

def set_parameters(model, parameters):
    params_dict = zip(model.state_dict().keys(), parameters)
    state_dict = OrderedDict({k: torch.tensor(v) for k, v in params_dict})
    model.load_state_dict(state_dict, strict=True)


class BankClient(fl.client.NumPyClient):
    def __init__(self, train_path, test_path, model_input_dim):
        self.model = FraudModel(model_input_dim)
        self.loss_fn = torch.nn.BCEWithLogitsLoss()
        self.optimizer = torch.optim.Adam(self.model.parameters(), lr=0.001)
        self.device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
        self.model.to(self.device)

        # --- MODIFIED: Load train and test data ---
        print(f"Loading training data from: {train_path}")
        train_df = pd.read_csv(train_path)
        X_train = torch.tensor(train_df.drop('Class', axis=1).values, dtype=torch.float32)
        y_train = torch.tensor(train_df['Class'].values, dtype=torch.float32).view(-1, 1)
        self.train_loader = DataLoader(TensorDataset(X_train, y_train), batch_size=64, shuffle=True)

        print(f"Loading testing data from: {test_path}")
        test_df = pd.read_csv(test_path)
        X_test = torch.tensor(test_df.drop('Class', axis=1).values, dtype=torch.float32)
        y_test = torch.tensor(test_df['Class'].values, dtype=torch.float32).view(-1, 1)
        self.test_loader = DataLoader(TensorDataset(X_test, y_test), batch_size=64)

        self.num_examples = {"train": len(X_train), "test": len(X_test)}

    def get_parameters(self, config):
        return get_parameters(self.model)

    def set_parameters(self, parameters):
        set_parameters(self.model, parameters)

    def fit(self, parameters, config):
        self.set_parameters(parameters)
        epochs = config.get("epochs", 3)
        self.model.train()
        for _ in range(epochs):
            for X_batch, y_batch in self.train_loader: # Use train_loader
                X_batch, y_batch = X_batch.to(self.device), y_batch.to(self.device)
                self.optimizer.zero_grad()
                outputs = self.model(X_batch)
                loss = self.loss_fn(outputs, y_batch)
                loss.backward()
                self.optimizer.step()
        return get_parameters(self.model), self.num_examples["train"], {}

    def evaluate(self, parameters, config):
        self.set_parameters(parameters)
        self.model.eval()
        total_loss = 0.0
        correct = 0
        with torch.no_grad():
            for X_batch, y_batch in self.test_loader: # Use test_loader
                X_batch, y_batch = X_batch.to(self.device), y_batch.to(self.device)
                outputs = self.model(X_batch)
                total_loss += self.loss_fn(outputs, y_batch).item() * X_batch.size(0)
                predicted = torch.round(torch.sigmoid(outputs))
                correct += (predicted == y_batch).sum().item()
        
        loss = total_loss / self.num_examples["test"]
        accuracy = correct / self.num_examples["test"]
        print(f"Client evaluated on test set: Loss {loss:.4f}, Accuracy {accuracy:.4f}")
        return loss, self.num_examples["test"], {"accuracy": accuracy}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Flower Client")
    parser.add_argument("--bank_id", type=str, required=True, choices=["a", "b", "c"], help="ID of the bank (a, b, or c)")
    parser.add_argument("--server_address", type=str, default="localhost:8080", help="gRPC server address (default: localhost:8081)")
    args = parser.parse_args()

    INPUT_DIM = 30 # Ensure this is correct
    train_path = os.path.join("data", f"bank_{args.bank_id}_train.csv")
    test_path = os.path.join("data", f"bank_{args.bank_id}_test.csv")
    
    client = BankClient(train_path, test_path, INPUT_DIM)
    fl.client.start_numpy_client(server_address=args.server_address, client=client)