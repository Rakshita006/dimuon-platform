import { mkdirSync, writeFileSync } from "node:fs";
import { Queue, QueueEvents } from "bullmq";

const TOTAL = 61_540_413;
const SIZE = 2_000_000;
const connection = { host: "localhost", port: 6379 };
const queue = new Queue("chunks", { connection });
const events = new QueueEvents("chunks", { connection });
events.setMaxListeners(0);
await events.waitUntilReady();

const specs = [];
for (let start = 0; start < TOTAL; start += SIZE) {
  specs.push({
    name: "chunk",
    data: { start, stop: Math.min(start + SIZE, TOTAL) },
    opts: { attempts: 3 },
  });
}

const began = Date.now();
const jobs = await queue.addBulk(specs);
const results = await Promise.all(
  jobs.map((job) => job.waitUntilFinished(events, 600_000)),
);

const counts: number[] = new Array(1000).fill(0);
for (const result of results) {
  result.counts.forEach((c: number, i: number) => (counts[i] += c));
}

mkdirSync("../results", { recursive: true });
writeFileSync("../results/latest.json", JSON.stringify(counts));
const pairs = counts.reduce((a, b) => a + b, 0);
console.log(`jobs: ${jobs.length}  pairs: ${pairs}  time: ${(Date.now() - began) / 1000} s`);

await events.close();
await queue.close();