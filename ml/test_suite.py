from fastapi.testclient import TestClient
from suite import app, simulate
c = TestClient(app)

def test_analyze():
    r = c.post("/analyze", json={"history": simulate(3, 24).tolist()}).json()
    assert set(r["forecast"]) == {"cnn", "gru", "transformer", "lstm"}
    assert all(0 <= p <= 1 for p in r["dry_risk"].values())

def test_rejects_bad_input():
    assert c.post("/analyze", json={"history": [[1, 2, 3]]}).status_code == 400

def test_curve_and_metrics():
    r = c.post("/analyze", json={"history": simulate(3, 24).tolist()}).json()
    assert len(r["curve"]) == 6 and len(r["dry_risk"]) == 5
    assert "lstm" in c.get("/metrics").json()["forecast_mae"]
