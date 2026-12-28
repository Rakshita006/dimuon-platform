import numpy as np
from worker.analysis import invariant_mass, process_range

FILE = "data/Run2012BC_DoubleMuParked_Muons.root"


def test_back_to_back_muons():
    pt = np.array([[45.6, 45.6]])
    eta = np.zeros((1, 2))
    phi = np.array([[0.0, np.pi]])
    m = np.full((1, 2), 0.105658)
    expected = 2 * np.sqrt(45.6**2 + 0.105658**2)
    assert np.isclose(invariant_mass(pt, eta, phi, m)[0], expected)


def test_split_equals_whole():
    whole = process_range(FILE, 0, 200_000)
    parts = process_range(FILE, 0, 70_000) + process_range(FILE, 70_000, 200_000)
    assert np.array_equal(whole, parts)