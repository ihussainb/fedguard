import flwr as fl
import torch
import os
import mlflow
import mlflow.pytorch 
import pandas as pd
from collections import OrderedDict
from models.model import FraudModel
from federated.client_node import get_parameters, set_parameters

# --- Configuration ---
SERVER_ADDRESS = "0.0.0.0:8080"
# MODEL_SAVE_PATH is no longer needed as we save directly to MLflow
INPUT_DIM = 30

class CustomFedAvg(fl.server.strategy.FedAvg):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

    # --- MODIFIED: Log model to MLflow instead of saving to a static file ---
    def aggregate_fit(self, server_round, results, failures):
        """Aggregate fit results, save the model as an MLflow artifact."""
        aggregated_parameters, metrics = super().aggregate_fit(server_round, results, failures)
        
        if aggregated_parameters is not None:
            print(f"Server Round {server_round}: Aggregation successful. Logging global model to MLflow...")
            
            # Create a PyTorch model from the aggregated parameters
            global_model = FraudModel(INPUT_DIM)
            aggregated_ndarrays = fl.common.parameters_to_ndarrays(aggregated_parameters)
            set_parameters(global_model, aggregated_ndarrays)
            
            # --- Log the model to MLflow ---
            # This saves the model in a versioned folder within the MLflow run's artifacts.
            mlflow.pytorch.log_model(
                pytorch_model=global_model,
                artifact_path=f"global_model_round_{server_round}", # Creates a unique folder for each round's model
                registered_model_name="federated-fraud-model" # Registers the model for easy access and versioning
            )
            print(f"Global model for round {server_round} logged as MLflow artifact.")

        return aggregated_parameters, metrics

    def aggregate_evaluate(self, server_round, results, failures):
        """Aggregate evaluation results from clients and log to MLflow."""
        if not results:
            return None, {}

        # Aggregate loss using the parent class's logic
        aggregated_loss, _ = super().aggregate_evaluate(server_round, results, failures)

        # --- Manually calculate the weighted average of the accuracy ---
        # Get the 'accuracy' metric and number of examples from each client's result
        accuracies = [r.metrics["accuracy"] * r.num_examples for _, r in results]
        examples = [r.num_examples for _, r in results]

        # Calculate the weighted average accuracy
        aggregated_accuracy = sum(accuracies) / sum(examples)

        print(f"Server Round {server_round}: Aggregated Loss: {aggregated_loss:.4f}, Aggregated Accuracy: {aggregated_accuracy:.4f}")

        # Log metrics to MLflow
        mlflow.log_metric("aggregated_loss", aggregated_loss, step=server_round)
        mlflow.log_metric("aggregated_accuracy", aggregated_accuracy, step=server_round)
            
        # Return the aggregated loss and the new aggregated accuracy metric
        return aggregated_loss, {"accuracy": aggregated_accuracy}

# --- Main server logic ---
def start_server(num_rounds=5, min_clients=3):
    """Initializes and starts the MLflow-tracked Flower server."""
    
    mlflow.set_experiment("Federated Fraud Detection")
    with mlflow.start_run(run_name=f"FL_run_{pd.Timestamp.now().strftime('%Y%m%d_%H%M%S')}"):
        
        mlflow.log_param("num_rounds", num_rounds)
        mlflow.log_param("min_clients", min_clients)
        mlflow.log_param("strategy", "FedAvg")

        initial_model = FraudModel(INPUT_DIM)
        initial_parameters_list = get_parameters(initial_model)
        initial_parameters_flwr = fl.common.ndarrays_to_parameters(initial_parameters_list)

        strategy = CustomFedAvg(
            fraction_fit=1.0,
            fraction_evaluate=1.0,
            min_fit_clients=min_clients,
            min_evaluate_clients=min_clients,
            min_available_clients=min_clients,
            initial_parameters=initial_parameters_flwr,
        )

        print(f"Starting Flower server with MLflow tracking for {num_rounds} rounds...")
        fl.server.start_server(
            server_address=SERVER_ADDRESS,
            strategy=strategy,
            config=fl.server.ServerConfig(num_rounds=num_rounds)
        )
        
        print("Federated training finished. MLflow run has ended.")


if __name__ == "__main__":
    start_server(num_rounds=5, min_clients=3)