import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy.optimize import curve_fit
from scipy.special import voigt_profile
from scipy.stats import cauchy, crystalball

from worker.analysis import BINS

WIDTH_Z = 2.4955  # GeV, kept fixed
STEP = 0.05
T = np.arange(-20, 20 + STEP, STEP)  # detector mass shifts, GeV

counts = np.load("reference.npy")
centres = np.sqrt(BINS[:-1] * BINS[1:])
widths = np.diff(BINS)


def voigt(x, mass, sigma):
    return voigt_profile(x - mass, sigma, WIDTH_Z / 2)


def tailed(x, mass, sigma, beta, m):
    resolution = crystalball.pdf(T, beta, m, scale=sigma)
    shape = cauchy.pdf(x[:, None] - T, loc=mass, scale=WIDTH_Z / 2)
    return shape @ resolution * STEP


# signal function, starting values, lower bounds, upper bounds
SIGNALS = {
    "voigt": (voigt, [91, 1.5], [85, 0.1], [97, 6]),
    "tailed": (tailed, [91, 1.5, 1.5, 3], [85, 0.1, 0.3, 1.01], [97, 6, 5, 50]),
}
BACKGROUNDS = {
    "exponential": lambda x, b, k: b * np.exp(k * (x - 91)),
    "linear": lambda x, b, k: b + k * (x - 91),
}


def fit(low, high, signal, background):
    use = (centres > low) & (centres < high)
    x, y, w = centres[use], counts[use], widths[use]
    shape, start, lower, upper = SIGNALS[signal]

    def model(x, n, b, k, *p):
        return (n * shape(x, *p) + BACKGROUNDS[background](x, b, k)) * w

    p, cov = curve_fit(
        model, x, y,
        p0=[y.sum(), y.min() / w.mean(), 0, *start],
        sigma=np.sqrt(y), absolute_sigma=True,
        bounds=([0, 0, -np.inf, *lower], [np.inf, np.inf, np.inf, *upper]),
        x_scale="jac",
    )
    best = model(x, *p)
    chi2 = np.sum((y - best)**2 / y) / (len(x) - len(p))
    return p, np.sqrt(np.diag(cov)), chi2, x, y, best


for signal in SIGNALS:
    for low, high in [(81, 101), (76, 106), (86, 96)]:
        for background in BACKGROUNDS:
            p, err, chi2, *_ = fit(low, high, signal, background)
            print(f"{signal:6s} {low}-{high} {background:11s} "
                  f"mass {p[3]:.3f} +/- {err[3]:.3f}  chi2/ndf {chi2:.0f}")

*_, x, y, best = fit(81, 101, "tailed", "exponential")
fig, (top, bottom) = plt.subplots(2, 1, sharex=True, height_ratios=[3, 1])
top.errorbar(x, y, np.sqrt(y), fmt="k.", label="data")
top.plot(x, best, label="fit")
top.set_ylabel("Events per bin")
top.legend()
bottom.plot(x, (y - best) / np.sqrt(y), "k.")
bottom.axhline(0)
bottom.set_ylabel("Pull")
bottom.set_xlabel("Dimuon invariant mass [GeV]")
fig.savefig("docs/zfit.png", dpi=150)