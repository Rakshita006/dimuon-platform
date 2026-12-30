import { Queue, QueueEvents } from "bullmq";

const connection = { host: "localhost", port: 6379 };
const queue = new Queue("chunks", { connection });
const events = new QueueEvents("chunks", { connection });
await events.waitUntilReady();

const job = await queue.add("chunk", { start: 0, stop: 200_000 }, { attempts: 3 });
console.log("result:", await job.waitUntilFinished(events, 60_000));

await events.close();
await queue.close();