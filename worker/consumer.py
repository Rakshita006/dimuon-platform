import asyncio
import os

import psycopg
from bullmq import Worker

from worker.analysis import process_range

FILE = "data/Run2012BC_DoubleMuParked_Muons.root"
DB = os.getenv("DATABASE_URL", "postgresql://dimuon:dimuon@localhost:5432/dimuon")


def handle(run_id, start, stop):
    counts = process_range(FILE, start, stop)
    with psycopg.connect(DB) as conn:
        conn.execute(
            """INSERT INTO chunk_results (run_id, start_event, counts, worker)
               VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING""",
            (run_id, start, counts.tolist(), os.getpid()),
        )
        conn.commit()  # make this chunk visible to other workers first
        conn.execute(
            """UPDATE runs SET seconds = EXTRACT(EPOCH FROM now() - created_at)
               WHERE id = %s AND seconds IS NULL AND total_chunks =
                 (SELECT count(*) FROM chunk_results WHERE run_id = %s)""",
            (run_id, run_id),
        )


async def process(job, token):
    d = job.data
    print(f"[{os.getpid()}] job {job.id}: events {d['start']} to {d['stop']}", flush=True)
    await asyncio.to_thread(handle, d["runId"], d["start"], d["stop"])
    return {"ok": True}


async def main():
    Worker("chunks", process, {
        "connection": os.getenv("REDIS_URL", "redis://localhost:6379"),
        "lockDuration": 10_000,
        "stalledInterval": 5_000,
    })
    print(f"worker {os.getpid()} waiting for jobs", flush=True)
    await asyncio.Event().wait()


asyncio.run(main())