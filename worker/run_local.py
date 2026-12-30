import time

import numpy as np
import uproot

from worker.analysis import process_range
from worker.chunks import make_chunks

FILE = "data/Run2012BC_DoubleMuParked_Muons.root"

with uproot.open(FILE) as f:
    total = f["Events"].num_entries

chunks = make_chunks(total, 2_000_000)
began = time.perf_counter()
counts = 0
for i, (start, stop) in enumerate(chunks, 1):
    counts = counts + process_range(FILE, start, stop)
    print(f"chunk {i}/{len(chunks)} done")

np.save("reference.npy", counts)
print(f"pairs: {counts.sum()}  time: {time.perf_counter() - began:.1f} s")