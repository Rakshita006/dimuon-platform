import json
import os
import statistics
import subprocess
import sys
import time
import urllib.request

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

API = "http://localhost:3000/runs"
REFERENCE = np.load("reference.npy")


def one_run():
    request = urllib.request.Request(API, method="POST")
    with urllib.request.urlopen(request) as r:
        run_id = json.load(r)["runId"]
    while True:
        time.sleep(2)
        with urllib.request.urlopen(f"{API}/{run_id}") as r:
            run = json.load(r)
        if run["status"] == "done" and run["seconds"] is not None:
            assert np.array_equal(run["counts"], REFERENCE), "MISMATCH"
            return run["seconds"]


def timed(n, repeats):
    workers = [subprocess.Popen([sys.executable, "-m", "worker.consumer"],
                                stdout=subprocess.DEVNULL) for _ in range(n)]
    try:
        time.sleep(3)
        return [one_run() for _ in range(repeats)]
    finally:
        for w in workers:
            w.terminate()
            w.wait()


timed(1, 1)  # warm-up, not recorded
results = {1: [], 2: [], 4: []}
for round_no in range(3):
    for n in (1, 2, 4):
        results[n] += timed(n, 1)
        print(f"round {round_no + 1}, {n} workers: {results[n][-1]:.1f} s", flush=True)

medians = {n: statistics.median(t) for n, t in results.items()}
for n, t in medians.items():
    print(f"{n} workers: median {t:.1f} s, speed-up {medians[1] / t:.2f}x")

os.makedirs("docs", exist_ok=True)
with open("docs/benchmark.json", "w") as f:
    json.dump(results, f, indent=2)
plt.plot(list(medians), [medians[1] / t for t in medians.values()], "o-", label="measured")
plt.plot([1, 4], [1, 4], "--", label="ideal")
plt.xlabel("Workers")
plt.ylabel("Speed-up")
plt.legend()
plt.savefig("docs/scaling.png", dpi=150)