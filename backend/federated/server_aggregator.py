import flwr as fl
import torch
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
INPUT_DIM = 30


class LoggingFedAvg(fl.server.strategy.FedAvg):
    def aggregate_fit(self, server_round, results, failures):
        aggregated_parameters, metrics = super().aggregate_fit(server_round, results, failures)
        if aggregated_parameters is not None:
            print(f"Server Round {server_round}: Aggregation successful. Logging model to MLflow...")
            global_model = FraudModel(INPUT_DIM)
            aggregated_ndarrays = fl.common.parameters_to_ndarrays(aggregated_parameters)
            set_parameters(global_model, aggregated_ndarrays)
            mlflow.pytorch.log_model(
                pytorch_model=global_model,
                artifact_path=f"global_model_round_{server_round}",
                registered_model_name="federated-fraud-model",
            )
        return aggregated_parameters, metrics

    def aggregate_evaluate(self, server_round, results, failures):
        if not results:
            return None, {}
        aggregated_loss, _ = super().aggregate_evaluate(server_round, results, failures)
        accuracies = [r.metrics["accuracy"] * r.num_examples for _, r in results]
        examples = [r.num_examples for _, r in results]
        aggregated_accuracy = sum(accuracies) / sum(examples)
        print(f"Server Round {server_round}: Loss: {aggregated_loss:.4f}, Accuracy: {aggregated_accuracy:.4f}")
        mlflow.log_metric("aggregated_loss", aggregated_loss, step=server_round)
        mlflow.log_metric("aggregated_accuracy", aggregated_accuracy, step=server_round)
        return aggregated_loss, {"accuracy": aggregated_accuracy}


class LoggingFedProx(fl.server.strategy.FedProx):
    def aggregate_fit(self, server_round, results, failures):
        aggregated_parameters, metrics = super().aggregate_fit(server_round, results, failures)
        if aggregated_parameters is not None:
            print(f"Server Round {server_round}: Aggregation successful. Logging model to MLflow...")
            global_model = FraudModel(INPUT_DIM)
            aggregated_ndarrays = fl.common.parameters_to_ndarrays(aggregated_parameters)
            set_parameters(global_model, aggregated_ndarrays)
            mlflow.pytorch.log_model(
                pytorch_model=global_model,
                artifact_path=f"global_model_round_{server_round}",
                registered_model_name="federated-fraud-model",
            )
        return aggregated_parameters, metrics

    def aggregate_evaluate(self, server_round, results, failures):
        if not results:
            return None, {}
        aggregated_loss, _ = super().aggregate_evaluate(server_round, results, failures)
        accuracies = [r.metrics["accuracy"] * r.num_examples for _, r in results]
        examples = [r.num_examples for _, r in results]
        aggregated_accuracy = sum(accuracies) / sum(examples)
        print(f"Server Round {server_round}: Loss: {aggregated_loss:.4f}, Accuracy: {aggregated_accuracy:.4f}")
        mlflow.log_metric("aggregated_loss", aggregated_loss, step=server_round)
        mlflow.log_metric("aggregated_accuracy", aggregated_accuracy, step=server_round)
        return aggregated_loss, {"accuracy": aggregated_accuracy}


def start_server(args):
    """Initializes and starts the server with the chosen strategy and DP logging."""
    mlflow.set_experiment("Federated Fraud Detection")
    with mlflow.start_run(run_name=f"{args.strategy}_DP_run_{pd.Timestamp.now().strftime('%Y%m%d_%H%M%S')}"):
        mlflow.log_param("strategy", f"{args.strategy}_DP")
        mlflow.log_param("num_rounds", args.num_rounds)

        def fit_config(server_round: int):
            config = {
                "local_epochs": 3,
                "strategy_name": args.strategy,
            }
            if args.strategy == "FedProx":
                config["mu"] = args.mu
            return config

        if args.strategy == "FedProx":
            mlflow.log_param("fedprox_mu", args.mu)

        mlflow.log_param("dp_noise_multiplier", 1.1)
        mlflow.log_param("dp_max_grad_norm", 1.0)

        initial_model = FraudModel(INPUT_DIM)
        initial_parameters_flwr = fl.common.ndarrays_to_parameters(get_parameters(initial_model))

        strategy_class = LoggingFedProx if args.strategy == "FedProx" else LoggingFedAvg

        strategy_params = {
            "on_fit_config_fn": fit_config,
            "initial_parameters": initial_parameters_flwr,
            "fraction_fit": 1.0,
            "fraction_evaluate": 1.0,
            "min_fit_clients": args.min_clients,
            "min_evaluate_clients": args.min_clients,
            "min_available_clients": args.min_clients,
        }
        if args.strategy == "FedProx":
            strategy_params["proximal_mu"] = args.mu

        strategy = strategy_class(**strategy_params)

        print(f"Starting server with '{args.strategy}_DP' strategy for {args.num_rounds} rounds...")
        fl.server.start_server(
            server_address=SERVER_ADDRESS,
            strategy=strategy,
            config=fl.server.ServerConfig(num_rounds=args.num_rounds)
        )
        print("Federated training finished.")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Flower Server")
    parser.add_argument("--strategy", type=str, choices=["FedAvg", "FedProx"], default="FedAvg")
    parser.add_argument("--num_rounds", type=int, default=5)
    parser.add_argument("--min_clients", type=int, default=3)
    parser.add_argument("--mu", type=float, default=0.01)
    args = parser.parse_args()
    start_server(args)