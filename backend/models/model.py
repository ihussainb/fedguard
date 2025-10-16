import torch
import torch.nn as nn
import torch.nn.functional as F

class FraudModel(nn.Module):
    def __init__(self, input_dim):
        super().__init__()
        # Define a simple MLP architecture
        self.fc1 = nn.Linear(input_dim, 32)
        self.fc2 = nn.Linear(32, 16)
        self.fc3 = nn.Linear(16, 1) # Output for binary classification (changed from 16, 1 to 1)

    def forward(self, x):
        x = F.relu(self.fc1(x))
        x = F.relu(self.fc2(x))
        x = self.fc3(x) # Raw logits for BCELossWithLogits
        return x