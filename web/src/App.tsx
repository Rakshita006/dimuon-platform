import { useEffect, useState, type PointerEvent } from "react";

type Run = {
  status: string; completed: number; total: number;
  seconds: number | null; counts: number[] | null;
  chunks: { start: number; worker: number }[];
};

const VIEWS = [
  { name: "Full spectrum", lo: 0.25, hi: 300, log: true, ticks: [0.3, 1, 3, 10, 30, 100, 300],
    about: "Each sharp peak is a particle decaying into two muons, sitting on a background of other muon pairs. The broad bump near 30 GeV is not a particle: it comes from the trigger, the system that chose which collisions to record." },
  { name: "J/ψ", lo: 2.6, hi: 4, log: false, ticks: [2.8, 3.1, 3.4, 3.7],
    about: "The J/ψ (about 3.1 GeV) is made of a charm quark and a charm antiquark. Its discovery in 1974 was strong evidence for the charm quark. The smaller peak near 3.7 GeV is the ψ(2S), a heavier excited state." },
  { name: "Υ", lo: 8.5, hi: 11.5, log: false, ticks: [9, 9.5, 10, 10.5, 11],
    about: "The Υ (upsilon) is made of a bottom quark and a bottom antiquark, and was discovered in 1977. The three peaks, near 9.46, 10.02 and 10.36 GeV, are its lowest state and two excited states." },
  { name: "Z", lo: 70, hi: 110, log: false, ticks: [70, 80, 91, 100, 110],
    about: "The Z boson (about 91 GeV) is one of the carriers of the weak force, discovered at CERN in 1983. The peak is broad mainly because the Z is very short-lived, with detector resolution adding to the width." },
];
const LABELS: [number, string][] = [
  [0.548, "η"], [0.78, "ρ/ω"], [1.02, "φ"], [3.097, "J/ψ"], [3.686, "ψ(2S)"],
  [9.46, "Υ"], [30, "trigger effect"], [91.19, "Z"],
];
const massOfBin = (i: number) => 0.25 * 1200 ** ((i + 0.5) / 1000);
const fmt = (n: number) => n.toLocaleString("en-US");
const W = 1000, H = 460, L = 75, R = 20, T = 30, B = 55;

function Spectrum({ counts, view }: { counts: number[]; view: (typeof VIEWS)[number] }) {
  const [hover, setHover] = useState<{ m: number; c: number } | null>(null);
  const [linear, setLinear] = useState(false);
  const log = view.log && !linear;
  const data = counts
    .map((c, i) => ({ m: massOfBin(i), c }))
    .filter((d) => d.m >= view.lo && d.m <= view.hi);
  const max = Math.max(...data.map((d) => d.c), 10);
  const min = Math.max(Math.min(...data.map((d) => d.c)), 1);
  const low = Math.floor(Math.log10(min));
  const high = Math.ceil(Math.log10(max * 1.5));
  const span = Math.log(view.hi / view.lo);
  const x = (m: number) => L + (Math.log(m / view.lo) / span) * (W - L - R);
  const y = (c: number) => {
    const f = log
      ? (Math.log10(Math.max(c, 1)) - low) / (high - low)
      : c / (max * 1.15);
    return H - B - Math.max(f, 0) * (H - T - B);
  };
  const yTicks = log
    ? Array.from({ length: high - low + 1 }, (_, i) => 10 ** (low + i))
    : [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * max));

  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - box.left) / box.width) * W;
    const m = view.lo * Math.exp(((sx - L) / (W - L - R)) * span);
    setHover(data.reduce((a, b) => (Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a)));
  }



  return (
    <>
    {view.log && (
  <button className="scale" onClick={() => setLinear(!linear)}>
    {linear ? "Switch to log scale" : "Switch to linear scale"}
  </button>
)}
      <p className="readout">
        {hover ? `${hover.m.toFixed(3)} GeV: ${fmt(hover.c)} pairs in this bin`
               : "Hover over the plot to read values"}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">
              {Intl.NumberFormat("en", { notation: "compact" }).format(t)}
            </text>
          </g>
        ))}
        {view.ticks.map((t) => (
          <text key={t} x={x(t)} y={H - B + 20} textAnchor="middle">{t}</text>
        ))}
        <polyline pathLength={1} className="line" points={data.map((d) => `${x(d.m)},${y(d.c)}`).join(" ")} />
        {LABELS.filter(([m]) => m >= view.lo && m <= view.hi).map(([m, name]) => {
          const peak = Math.max(...data.filter((d) => Math.abs(d.m / m - 1) < 0.02).map((d) => d.c));
          return <text key={name} x={x(m)} y={y(peak) - 8} textAnchor="middle" className="label">{name}</text>;
        })}
        {hover && <circle cx={x(hover.m)} cy={y(hover.c)} r="4" className="dot" />}
        <text x={(W + L) / 2} y={H - 8} textAnchor="middle">Dimuon invariant mass [GeV]</text>
        <text transform={`translate(16 ${H / 2}) rotate(-90)`} textAnchor="middle">Muon pairs per bin</text>
      </svg>
    </>
  );
}

const COLORS = ["#22c55e", "#38bdf8", "#f59e0b", "#e879f9", "#f87171", "#a3e635"];

function ChunkGrid({ run }: { run: Run }) {
  const workers = [...new Set(run.chunks.map((c) => c.worker))].sort((a, b) => a - b);
  const color = (w: number) => COLORS[workers.indexOf(w) % COLORS.length];
  return (
    <section className="card">
      <div className="grid-chunks">
        {Array.from({ length: run.total }, (_, i) => {
          const chunk = run.chunks.find((c) => c.start === i * 2_000_000);
          return (
            <div key={i} className="chunk" style={chunk && { background: color(chunk.worker), color: "#000" }}>
              {i + 1}
            </div>
          );
        })}
      </div>
      <p>
        {workers.map((w) => (
          <span key={w} className="legend">
            <i style={{ background: color(w) }} />
            Worker {w}: {run.chunks.filter((c) => c.worker === w).length} chunks
          </span>
        ))}
      </p>
    </section>
  );
}

type PastRun = { id: number; seconds: number | null; total_chunks: number; completed: number; workers: number };

function RunHistory({ refresh }: { refresh: boolean }) {
  const [runs, setRuns] = useState<PastRun[]>([]);

  useEffect(() => {
    const url = import.meta.env.VITE_DEMO === "true" ? "/demo-runs.json" : "/runs";
    fetch(url).then((r) => (r.ok ? r.json() : [])).then(setRuns).catch(() => setRuns([]));
  }, [refresh]);

  if (runs.length === 0) return null;
  return (
    <section className="card history">
      <h2>Recent runs</h2>
            <table>
        <thead><tr><th>Run</th><th>Chunks</th><th>Workers</th><th>Time</th><th>Events/s</th></tr></thead>
        <tbody>
          {runs.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.completed} / {r.total_chunks}</td>
              <td>{r.workers || "–"}</td>
              <td>{r.seconds === null ? "unfinished" : `${r.seconds.toFixed(1)} s`}</td>
              <td>{r.seconds && r.completed === r.total_chunks ? `${(61.540413 / r.seconds).toFixed(1)} M` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function QueueStatus() {
  const [s, setS] = useState<{ waiting: number; active: number; failed: number } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      fetch("/status").then((r) => (r.ok ? r.json() : null)).then(setS).catch(() => setS(null));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="readout">
      {s ? `Queue: ${s.waiting} waiting · ${s.active} active · ${s.failed} failed (all runs)`
         : "Queue status unavailable"}
    </p>
  );
}

const DEMO = import.meta.env.VITE_DEMO === "true";
export default function App() {
  const [id, setId] = useState<number | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [view, setView] = useState(VIEWS[0]);
  const [error, setError] = useState("");
  const finished = run?.status === "done" && run.seconds !== null;
  const busy = id !== null && !finished && !error;

  async function start() {
    setRun(null); setId(null); setError("");
        if (DEMO) {
      const data = await (await fetch("/demo-run.json")).json();
      setId(data.id);
      let n = 0;
      const timer = setInterval(() => {
        n += 1;
        const done = n >= data.total;
        setRun({ ...data, completed: n, chunks: data.chunks.slice(0, n),
          status: done ? "done" : "running",
          seconds: done ? data.seconds : null, counts: done ? data.counts : null });
        if (done) clearInterval(timer);
      }, 300);
      return;
    }

    try {
      const res = await fetch("/runs", { method: "POST" });
      if (!res.ok) throw new Error();
      setId((await res.json()).runId);
    } catch {
      setError("Could not start a run. Is the API running?");
    }
  }

  useEffect(() => {
        if (id === null || DEMO) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/runs/${id}`);
        if (!res.ok) throw new Error();
        const data: Run = await res.json();
        setRun(data);
        if (data.status === "done" && data.seconds !== null) clearInterval(timer);
      } catch {
        setError("Lost contact with the API.");
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [id]);

  function download(counts: number[]) {
    const csv = "mass_GeV,pairs\n" + counts.map((c, i) => `${massOfBin(i)},${c}`).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `run-${id}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const cards = [
    ["Run", id ?? "–"],
    ["Chunks", run ? `${run.completed} / ${run.total}` : "–"],
    ["Time", finished ? `${run!.seconds!.toFixed(1)} s` : "–"],
    ["Muon pairs", run?.counts ? fmt(run.counts.reduce((a, b) => a + b, 0)) : "–"],
  ];

  return (
    <main>
      <header>
        <div>
          <h1>Distributed CMS dimuon analysis</h1>
          <p>61.5 million events from CMS Open Data, processed by parallel workers</p>
        </div>
        <button className="primary" onClick={start} disabled={busy}>
          {busy ? "Running…" : "Start run"}
        </button>
      </header>
      {DEMO && <p className="readout">Online demo: replays a recorded run. No data is processed live.</p>}
      {import.meta.env.VITE_DEMO !== "true" && <QueueStatus />}
      {error && <p role="alert">{error}</p>}
      <section className="cards">
        {cards.map(([label, value]) => (
          <div className="card" key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
      </section>
      <progress value={run?.completed ?? 0} max={run?.total ?? 1} />
      {run && <ChunkGrid run={run} />}

      {!run?.counts && (
  <section className="card">
    {busy && <div className="spinner" role="status" aria-label="Processing" />}
    <h2>{busy ? "Workers are processing the data…" : "What happens when you click Start run?"}</h2>
    <div className="cards">
      {[
        ["1. Split", "The events are divided into 31 chunks."],
        ["2. Queue", "Each chunk becomes a job in Redis."],
        ["3. Process", "Workers calculate the mass of each muon pair."],
        ["4. Combine", "The partial histograms are added into one graph."],
      ].map(([title, text]) => (
        <div className="card" key={title}><strong>{title}</strong><p>{text}</p></div>
      ))}
    </div>
  </section>
)}

      {run?.counts && (
        <section className="card">
          <nav>
            {VIEWS.map((v) => (
              <button key={v.name} aria-pressed={v === view} onClick={() => setView(v)}>{v.name}</button>
            ))}
            <button onClick={() => download(run.counts!)}>Download CSV</button>
          </nav>
          <Spectrum key={view.name} counts={run.counts} view={view} />
          <p className="readout">{view.about}</p>
        </section>
      )}

      <RunHistory refresh={finished} />
    </main>
  );
}