import awkward as ak
import numpy as np
import uproot

BRANCHES = ["nMuon", "Muon_pt", "Muon_eta", "Muon_phi", "Muon_mass", "Muon_charge"]
BINS = np.logspace(np.log10(0.25), np.log10(300), 1001)


def invariant_mass(pt, eta, phi, m):
    """Mass of each muon pair. Inputs have shape (events, 2)."""
    px, py, pz = pt * np.cos(phi), pt * np.sin(phi), pt * np.sinh(eta)
    energy = np.sqrt(px**2 + py**2 + pz**2 + m**2)
    m2 = energy.sum(1)**2 - px.sum(1)**2 - py.sum(1)**2 - pz.sum(1)**2
    return np.sqrt(np.maximum(m2, 0))


def process_range(path, start=0, stop=None):
    """Histogram of dimuon mass for events from start up to stop."""
    counts = np.zeros(len(BINS) - 1, dtype=np.int64)
    with uproot.open(path) as file:
        for chunk in file["Events"].iterate(BRANCHES, step_size="10 MB",
                                            entry_start=start, entry_stop=stop):
            ev = chunk[chunk.nMuon == 2]
            ev = ev[ak.sum(ev.Muon_charge, axis=1) == 0]
            values = (ak.to_numpy(ev[b]).astype(np.float64) for b in BRANCHES[1:5])
            counts += np.histogram(invariant_mass(*values), BINS)[0]
    return counts
