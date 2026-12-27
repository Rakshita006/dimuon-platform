import awkward as ak
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import uproot

FILE = "data/Run2012BC_DoubleMuParked_Muons.root"
BRANCHES = ["nMuon", "Muon_pt", "Muon_eta", "Muon_phi", "Muon_mass", "Muon_charge"]
MAX_EVENTS = 1_000_000  # set to None for the full file

bins = np.logspace(np.log10(0.25), np.log10(300), 1001)
counts = np.zeros(len(bins) - 1, dtype=np.int64)

tree = uproot.open(FILE)["Events"]
for chunk in tree.iterate(BRANCHES, step_size="50 MB", entry_stop=MAX_EVENTS):
    # keep events with exactly two muons of opposite charge
    ev = chunk[chunk.nMuon == 2]
    ev = ev[ak.sum(ev.Muon_charge, axis=1) == 0]

    pt, eta, phi, m = (ak.to_numpy(ev[b]).astype(np.float64) for b in BRANCHES[1:5])
    px, py, pz = pt * np.cos(phi), pt * np.sin(phi), pt * np.sinh(eta)
    energy = np.sqrt(px**2 + py**2 + pz**2 + m**2)

    # invariant mass of the pair
    m2 = energy.sum(1)**2 - px.sum(1)**2 - py.sum(1)**2 - pz.sum(1)**2
    mass = np.sqrt(np.maximum(m2, 0))
    counts += np.histogram(mass, bins)[0]

print("Muon pairs in histogram:", counts.sum())
plt.stairs(counts, bins)
plt.xscale("log")
plt.yscale("log")
plt.xlabel("Dimuon invariant mass [GeV]")
plt.ylabel("Events per bin")
plt.savefig("dimuon.png", dpi=150)
