import json

import numpy as np

with open("results/latest.json") as f:
    distributed = np.array(json.load(f))

match = np.array_equal(distributed, np.load("reference.npy"))
print("MATCH" if match else "MISMATCH")