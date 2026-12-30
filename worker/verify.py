import json
import sys
import urllib.request

import numpy as np

with urllib.request.urlopen(f"http://localhost:3000/runs/{sys.argv[1]}") as r:
    run = json.load(r)

if run["status"] != "done":
    sys.exit(f"still running: {run['completed']}/{run['total']}")
match = np.array_equal(run["counts"], np.load("reference.npy"))
print("MATCH" if match else "MISMATCH", f"time: {run['seconds']:.1f} s")