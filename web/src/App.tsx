import { useEffect, useState } from "react";

type Run = {
  status: string;
  completed: number;
  total: number;
  seconds: number | null;
  counts: number[] | null;
};

// bins are logarithmic from 0.25 to 300 GeV
const xOf = (mass: number) => (Math.log10(mass / 0.25) / Math.log10(1200)) * 1000;

function Histogram({ counts }: { counts: number[] }) {
  const top = Math.log10(Math.max(...counts, 10));
  const points = counts
    .map((c, i) => `${i},${400 - (Math.log10(Math.max(c, 1)) / top) * 390}`)
    .join(" ");
  return (
    <svg viewBox="0 0 1000 430" width="100%">
      <polyline points={points} fill="none" stroke="steelblue" />
      {[0.5, 1, 3.1, 9.5, 30, 91, 200].map((m) => (
        <text key={m} x={xOf(m)} y={420} textAnchor="middle" fontSize="14" fill="currentColor">
          {m}
        </text>
      ))}
    </svg>
  );
}

export default function App() {
  const [id, setId] = useState<number | null>(null);
  const [run, setRun] = useState<Run | null>(null);

  async function start() {
    setRun(null);
    const res = await fetch("/runs", { method: "POST" });
    setId((await res.json()).runId);
  }

  useEffect(() => {
    if (id === null) return;
    const timer = setInterval(async () => {
      const data: Run = await (await fetch(`/runs/${id}`)).json();
      setRun(data);
      if (data.status === "done") clearInterval(timer);
    }, 2000);
    return () => clearInterval(timer);
  }, [id]);

  const busy = id !== null && run?.status !== "done";

  return (
    <main style={{ padding: 24 }}>
      <h1>CMS dimuon analysis</h1>
      <button onClick={start} disabled={busy}>Start run</button>
      {run && (
        <p>
          Run {id}: {run.completed}/{run.total} chunks
          {run.seconds !== null && `, ${run.seconds.toFixed(1)} s`}
        </p>
      )}
      {run && <progress value={run.completed} max={run.total} />}
      {run?.counts && (
        <>
          <Histogram counts={run.counts} />
          <p>Dimuon invariant mass [GeV], both axes logarithmic</p>
        </>
      )}
    </main>
  );
}