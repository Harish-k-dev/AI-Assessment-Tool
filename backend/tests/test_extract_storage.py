import io, pytest
from app.evaluation.extract.pdf import classify
from app.storage.base import LocalStorage


def test_classify():
    assert classify(["x" * 500, "y" * 300]) == "GOOD"
    assert classify(["", "  "]) == "PARTIAL"
    assert classify([]) == "FAILED"


def test_storage_roundtrip_and_traversal(tmp_path):
    s = LocalStorage(str(tmp_path))
    s.save("a1/s1/1.pdf", io.BytesIO(b"hello"))
    assert open(s.open_path("a1/s1/1.pdf"), "rb").read() == b"hello"
    with pytest.raises(ValueError):
        s.open_path("../outside.txt")
