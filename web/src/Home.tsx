import { useRef, useState } from "react";
import About from "./About.tsx";

const FEATURES = [
  ["Real data", "61.5 million CMS collision events from CERN Open Data."],
  ["Parallel processing", "Chunks are handled by Python workers through a Redis queue."],
  ["Checked results", "Histograms are compared bin by bin with a single-process reference."],
  ["Measured scaling", "4 workers ran 2.8 times faster than 1 on one laptop (median of 3 runs)."],
];

const PLOTS = [
  ["zfit.png", "Z peak fit", "The peak is at 90.885 GeV. The pulls show the model is still not a good fit."],
  ["scaling.png", "Scaling with 10 MB read steps", "Speed-up with 1, 2 and 4 workers."],
  ["scaling_50mb.png", "Earlier attempt with 50 MB steps", "4 workers were slower than 1. Memory pressure is the suspected cause."],
];

export default function Home() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(PLOTS[0]);

  function show(plot: string[]) {
    setOpen(plot);
    dialog.current?.showModal();
  }

  return (
    <main>
      <header>
        <div>
          <h1>Finding particles in CMS collision data</h1>
          <p>When a particle decays into two muons, their energies and directions reveal its mass.</p>
        </div>
        <a className="cta" href="#analysis">Try the analysis →</a>
      </header>

      <section className="cards features">
        {FEATURES.map(([title, text]) => (
          <div className="card" key={title}><strong>{title}</strong><p>{text}</p></div>
        ))}
      </section>

      <About />

      <h2>Results</h2>
      <section className="plots">
        {PLOTS.map((plot) => {
          const [file, title, text] = plot;
          return (
            <figure className="card" key={file}>
              <button className="zoom" onClick={() => show(plot)} aria-label={`Enlarge: ${title}`}>
                <img src={`/${file}`} alt={title} />
              </button>
              <figcaption><b>{title}.</b> {text}</figcaption>
            </figure>
          );
        })}
      </section>

      <section className="card about how">
  <h2>How did we get these results?</h2>

  <details>
    <summary>Z peak fit</summary>
    <ol>
      <li>Take events with exactly two muons of opposite charge.</li>
      <li>Calculate the mass of each pair from the muons' momentum and direction.</li>
      <li>Count the pairs in narrow mass ranges (bins) to make a histogram.</li>
      <li>Around the Z, fit a curve: a particle peak with a low-side tail, plus a smooth background.</li>
      <li>Repeat with different ranges and backgrounds to see how much the answer moves.</li>
    </ol>
    <p>The lower panel shows how far each point is from the curve. Large values mean the model is still missing something.</p>
  </details>

  <details>
    <summary>Scaling with 10 MB read steps</summary>
    <ol>
      <li>Process the whole dataset with 1, 2 and 4 workers.</li>
      <li>Repeat 3 times, rotating through the worker counts.</li>
      <li>Take the median time for each.</li>
      <li>Check every result against the single-process reference.</li>
    </ol>
    <p>Speed-up is the time with 1 worker divided by the time with more workers: 45.1 s, 25.1 s and 16.0 s.</p>
  </details>

  <details>
    <summary>Earlier attempt with 50 MB steps</summary>
    <p>Each worker read 50 MB at a time, and each worker count was run 3 times in a row.
      The medians were 72.2 s, 57.6 s and 89.0 s for 1, 2 and 4 workers.</p>
    <p>After reducing the step to 10 MB, 4 workers became much faster. The test order also
      changed later, and memory was not profiled, so the cause is not proven.</p>
  </details>
</section>

      <dialog ref={dialog} className="lightbox" onClick={() => dialog.current?.close()}>
        <img src={`/${open[0]}`} alt={open[1]} />
        <p><b>{open[1]}.</b> {open[2]} Click anywhere to close.</p>
      </dialog>

      <section className="card about">
  <h2>Learn more</h2>
  <ul>
    <li><a href="https://en.wikipedia.org/wiki/Muon" target="_blank" rel="noreferrer">What is a muon?</a></li>
    <li><a href="https://home.cern/science/experiments/CMS" target="_blank" rel="noreferrer">The CMS experiment (CERN)</a></li>
    <li><a href="https://en.wikipedia.org/wiki/Invariant_mass" target="_blank" rel="noreferrer">Invariant mass</a></li>
    <li><a href="https://en.wikipedia.org/wiki/J/psi_meson" target="_blank" rel="noreferrer">The J/ψ particle</a></li>
    <li><a href="https://en.wikipedia.org/wiki/Upsilon_meson" target="_blank" rel="noreferrer">The Υ particle</a></li>
    <li><a href="https://en.wikipedia.org/wiki/W_and_Z_bosons" target="_blank" rel="noreferrer">W and Z bosons</a></li>
    <li><a href="https://opendata.cern.ch/record/12341" target="_blank" rel="noreferrer">The dataset used here</a></li>
  </ul>
</section>

      <section className="card">
        <h2>How it works</h2>
        <p>React → Express → Redis queue → Python workers → PostgreSQL</p>
        <a href="https://github.com/Rakshita006/dimuon-platform">View the code on GitHub</a>
      </section>
    </main>
  );
}