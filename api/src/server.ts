import express from "express";
import { Queue } from "bullmq";
import pg from "pg";

const TOTAL = 61_540_413;
const db = new pg.Pool({
  connectionString: "postgresql://dimuon:dimuon@localhost:5432/dimuon",
});
const queue = new Queue("chunks", { connection: { host: "localhost", port: 6379 } });
const app = express();
app.use(express.json());

app.post("/runs", async (req, res) => {
  const size = Number(req.body?.chunkSize ?? 2_000_000);
  if (!Number.isInteger(size) || size < 100_000) {
    res.status(400).json({ error: "chunkSize must be an integer >= 100000" });
    return;
  }
  const starts: number[] = [];
  for (let s = 0; s < TOTAL; s += size) starts.push(s);

  const run = await db.query(
    "INSERT INTO runs (total_chunks) VALUES ($1) RETURNING id",
    [starts.length],
  );
  const runId: number = run.rows[0].id;
  await queue.addBulk(
    starts.map((start) => ({
      name: "chunk",
      data: { runId, start, stop: Math.min(start + size, TOTAL) },
      opts: { attempts: 3 },
    })),
  );
  res.status(202).json({ runId, totalChunks: starts.length });
});

app.get("/runs", async (_req, res) => {
  const result = await db.query(
    `SELECT r.id, r.seconds, r.total_chunks,
            COUNT(c.start_event)::int AS completed,
            COUNT(DISTINCT c.worker)::int AS workers
     FROM runs r LEFT JOIN chunk_results c ON c.run_id = r.id
     GROUP BY r.id  HAVING COUNT(c.worker) > 0 ORDER BY r.id DESC LIMIT 10`,
  );
  res.json(result.rows);
});

app.get("/runs/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "invalid run id" });
    return;
  }
  const run = await db.query("SELECT * FROM runs WHERE id = $1", [id]);
  if (run.rows.length === 0) {
    res.status(404).json({ error: "run not found" });
    return;
  }
  const saved = await db.query(
    "SELECT start_event, worker, counts FROM chunk_results WHERE run_id = $1",
    [id],
  );
  const { total_chunks, seconds } = run.rows[0];
  const done = saved.rows.length === total_chunks;

  const counts: number[] = new Array(1000).fill(0);
  for (const row of saved.rows) {
    row.counts.forEach((c: string, i: number) => (counts[i] += Number(c)));
  }
  res.json({
    id,
    status: done ? "done" : "running",
    completed: saved.rows.length,
    total: total_chunks,
    seconds,
    counts: done ? counts : null,
    chunks: saved.rows.map((r) => ({ start: Number(r.start_event), worker: r.worker })),
    });
  });


  app.get("/status", async (_req, res) => {
  res.json(await queue.getJobCounts("waiting", "active", "failed"));
});

app.listen(3000, () => console.log("API on http://localhost:3000"));