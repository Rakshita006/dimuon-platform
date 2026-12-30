def make_chunks(total, size):
    """Split events 0..total into (start, stop) ranges; stop is excluded."""
    if size <= 0:
        raise ValueError("size must be positive")
    return [(start, min(start + size, total)) for start in range(0, total, size)]