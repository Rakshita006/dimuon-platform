import asyncio

from bullmq import Worker

from worker.analysis import process_range

FILE = "data/Run2012BC_DoubleMuParked_Muons.root"


async def process(job, token):
    start, stop = job.data["start"], job.data["stop"]
    print(f"job {job.id}: events {start} to {stop}")
    # run in a thread so the worker can keep renewing its lock on the job
    counts = await asyncio.to_thread(process_range, FILE, start, stop)
    return {"pairs": int(counts.sum())}


async def main():
    Worker("chunks", process, {"connection": "redis://localhost:6379"})
    print("worker waiting for jobs")
    await asyncio.Event().wait()


asyncio.run(main())