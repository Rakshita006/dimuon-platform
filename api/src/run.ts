import { mkdirSync, writeFileSync } from "node:fs";
import { Queue, QueueEvents } from "bullmq";
import pg from "pg";

const TOTAL = 61_540_413;
const SIZE = 2_000_000;
const db = new pg.Pool({
  connectionString: "postgresql://dimuon:dimuon@localhost:5432/dimuon",
});
const connection = { host: "localhost", port: 6379 };
const queue = new Queue("chunks", { connection });
const events = new QueueEvents("chunks", { connection });
queue.setMaxListeners(0);
events.setMaxListeners(0);
await events.waitUntilReady();

const starts: number[] = [];
for (let s = 0; s < TOTAL; s += SIZE) starts.push(s);

const run = await db.query(
  "INSERT INTO runs (total_chunks) VALUES ($1) RETURNING id",
  [starts.length],
);
const runId: number = run.rows[0].id;

const began = Date.now();
const jobs = await queue.addBulk(
  starts.map((start) => ({
    name: "chunk",
    data: { runId, start, stop: Math.min(start + SIZE, TOTAL) },
    opts: { attempts: 3 },
  })),
);
await Promise.all(jobs.map((j) => j.waitUntilFinished(events, 600_000)));
const seconds = (Date.now() - began) / 1000;

const saved = await db.query(
  "SELECT counts FROM chunk_results WHERE run_id = $1",
  [runId],
);
if (saved.rows.length !== starts.length) throw new Error("missing chunks");

const counts: number[] = new Array(1000).fill(0);
for (const row of saved.rows) {
  row.counts.forEach((c: string, i: number) => (counts[i] += Number(c)));
}

await db.query("UPDATE runs SET seconds = $1 WHERE id = $2", [seconds, runId]);
mkdirSync("../results", { recursive: true });
writeFileSync("../results/latest.json", JSON.stringify(counts));
const pairs = counts.reduce((a, b) => a + b, 0);
console.log(`run ${runId}  chunks: ${saved.rows.length}  pairs: ${pairs}  time: ${seconds} s`);

await events.close();
await queue.close();
await db.end();