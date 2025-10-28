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

import sys
import os

# Add the backend directory to sys.path to allow imports from models/
script_dir = os.path.dirname(__file__)
backend_dir = os.path.abspath(os.path.join(script_dir, '..'))  # Go up one level from 'federated'
sys.path.append(backend_dir)

import flwr as fl
import torch
from torch.utils.data import DataLoader, TensorDataset
import pandas as pd
from collections import OrderedDict
import argparse
from opacus import PrivacyEngine
from sklearn.preprocessing import StandardScaler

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
        self.device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
        self.global_parameters = None

        # --- Load and Scale Training Data ---
        print(f"Loading and scaling training data from: {train_path}")
        train_df = pd.read_csv(train_path)

        # We will scale 'Time' and 'Amount'
        self.scaler_amount = StandardScaler()
        self.scaler_time = StandardScaler()

        # Fit the scalers ONLY on the training data
        train_df['Amount'] = self.scaler_amount.fit_transform(train_df[['Amount']])
        train_df['Time'] = self.scaler_time.fit_transform(train_df[['Time']])

        X_train = torch.tensor(train_df.drop('Class', axis=1).values, dtype=torch.float32)
        y_train = torch.tensor(train_df['Class'].values, dtype=torch.float32).view(-1, 1)
        train_loader = DataLoader(TensorDataset(X_train, y_train), batch_size=64, shuffle=True, drop_last=True)

        # Instantiate model and optimizer
        model = FraudModel(model_input_dim)
        optimizer = torch.optim.Adam(model.parameters(), lr=0.001)

        # Attach Opacus Privacy Engine
        self.privacy_engine = PrivacyEngine()
        self.model, self.optimizer, self.train_loader = self.privacy_engine.make_private(
            module=model, optimizer=optimizer, data_loader=train_loader,
            noise_multiplier=1.1, max_grad_norm=1.0,
        )
        self.model.to(self.device)
        self.loss_fn = torch.nn.BCEWithLogitsLoss()

        # --- Load and Scale Testing Data ---
        print(f"Loading and scaling testing data from: {test_path}")
        test_df = pd.read_csv(test_path)

        # Transform the test data using the scalers fitted on the training data
        test_df['Amount'] = self.scaler_amount.transform(test_df[['Amount']])
        test_df['Time'] = self.scaler_time.transform(test_df[['Time']])

        X_test = torch.tensor(test_df.drop('Class', axis=1).values, dtype=torch.float32)
        y_test = torch.tensor(test_df['Class'].values, dtype=torch.float32).view(-1, 1)
        self.test_loader = DataLoader(TensorDataset(X_test, y_test), batch_size=64)

        self.num_examples = {"train": len(X_train), "test": len(X_test)}

    def get_parameters(self, config):
        return get_parameters(self.model)

    def set_parameters(self, parameters):
        set_parameters(self.model, parameters)
        # Keep a copy of the received global parameters for FedProx
        self.global_parameters = parameters

    def fit(self, parameters, config):
        self.set_parameters(parameters)
        epochs = config.get("local_epochs", 3)
        strategy_name = config.get("strategy_name", "FedAvg")
        self.model.train()
        for _ in range(epochs):
            for X_batch, y_batch in self.train_loader:
                X_batch, y_batch = X_batch.to(self.device), y_batch.to(self.device)
                self.optimizer.zero_grad()
                outputs = self.model(X_batch)
                loss = self.loss_fn(outputs, y_batch)
                if strategy_name == "FedProx":
                    mu = config.get("mu", 0.01)
                    proximal_term = 0.0
                    for local_param, global_param in zip(self.model._module.parameters(), [torch.tensor(p) for p in self.global_parameters]):
                        proximal_term += torch.sum(torch.square(local_param.cpu() - global_param))
                    loss += (mu / 2) * proximal_term
                loss.backward()
                self.optimizer.step()

        try:
            # Opacus can calculate the privacy budget spent so far
            epsilon = self.privacy_engine.get_epsilon(delta=1e-5) # delta is a standard small value
            print(f"  [DP Verification] Privacy budget spent (epsilon): {epsilon:.2f}")
        except Exception as e:
            print(f"  [DP Verification] Could not get epsilon: {e}")

        return get_parameters(self.model), self.num_examples["train"], {}

    def evaluate(self, parameters, config):
        self.set_parameters(parameters)
        self.model.eval()
        total_loss = 0.0
        correct = 0
        with torch.no_grad():
            for X_batch, y_batch in self.test_loader:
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