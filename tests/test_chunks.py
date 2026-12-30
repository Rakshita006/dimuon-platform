from worker.chunks import make_chunks


def test_chunks_cover_everything_once():
    assert make_chunks(10, 4) == [(0, 4), (4, 8), (8, 10)]