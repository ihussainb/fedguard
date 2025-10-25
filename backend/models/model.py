import torch
import torch.nn as nn
import torch.nn.functional as F

class FraudModel(nn.Module):
    """A PyTorch MLP model for binary classification."""
    def __init__(self, input_dim: int = 30):
        super(FraudModel, self).__init__()
        self.layer_1 = nn.Linear(input_dim, 64)
        self.dropout_1 = nn.Dropout(0.5)
        self.layer_2 = nn.Linear(64, 32)
        self.dropout_2 = nn.Dropout(0.5)
        self.output_layer = nn.Linear(32, 1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = F.relu(self.layer_1(x))
        x = self.dropout_1(x)
        x = F.relu(self.layer_2(x))
        x = self.dropout_2(x)
        x = self.output_layer(x)
        return x