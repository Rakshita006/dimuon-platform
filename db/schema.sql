CREATE TABLE IF NOT EXISTS runs (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT now(),
  total_chunks INT NOT NULL,
  seconds REAL
);
CREATE TABLE IF NOT EXISTS chunk_results (
  run_id INT REFERENCES runs(id),
  start_event BIGINT,
  counts BIGINT[] NOT NULL,
  PRIMARY KEY (run_id, start_event)
);

ALTER TABLE chunk_results ADD COLUMN IF NOT EXISTS worker INT;