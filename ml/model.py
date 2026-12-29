import numpy as np, torch
from torch import nn
CLASSES = ["healthy", "Early_blight", "Late_blight"]
def load(img):
    a = np.array(img.convert("RGB").resize((64, 64)), dtype=np.float32) / 255
    return torch.from_numpy(a).permute(2, 0, 1)
def block(i, o):
    return nn.Sequential(nn.Conv2d(i, o, 3, padding=1), nn.BatchNorm2d(o), nn.ReLU(), nn.MaxPool2d(2))
class CNN(nn.Module):
    def __init__(self):
        super().__init__()
        self.f = nn.Sequential(block(3, 16), block(16, 32), block(32, 64))
        self.out = nn.Linear(64, len(CLASSES))
    def forward(self, x):
        return self.out(self.f(x).mean((2, 3)))
