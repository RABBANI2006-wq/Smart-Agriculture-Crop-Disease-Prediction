"""Sensor models on SIMULATED data. Train: python suite.py | Serve: uvicorn suite:app --port 8000"""
import json, pathlib, threading, joblib, numpy as np, torch
from torch import nn
from fastapi import FastAPI, HTTPException
from sklearn.ensemble import RandomForestClassifier, IsolationForest, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, confusion_matrix
from sklearn.metrics import f1_score, mean_absolute_error as mae
from xgboost import XGBClassifier

T, H = 24, 6  # window length, forecast horizon (readings)
HERE = pathlib.Path(__file__).parent
SCALE = np.array([100, 50, 100], np.float32)  # moisture, temp, humidity

def simulate(seed, n=6000):
    r = np.random.default_rng(seed); m, t, h = 60.0, 30.0, 60.0; out = []
    for _ in range(n):
        t = np.clip(t + r.uniform(-1, 1), 18, 42); h = np.clip(h + r.uniform(-2, 2), 25, 90)
        m -= max(0, 0.5 + 0.04 * (t - 30) - 0.01 * (h - 60) + r.normal(0, 0.3))
        if m < r.uniform(14, 30): m = r.uniform(60, 75)
        out.append((m, t, h))
    return np.array(out, np.float32)

def dry_spans(d):
    # Irrigation is a manual action in the app, so no model should try to guess it:
    # keep only windows with no refill during the next H readings.
    return [i for i in range(len(d)-T-H) if np.all(np.diff(d[i+T-1:i+T+H, 0]) < 3)]

def windows(d):
    keep = dry_spans(d)
    X = np.stack([d[i:i+T] for i in keep])
    y = np.array([d[i+T+H-1, 0] for i in keep], np.float32)  # moisture H readings ahead
    return X, y

class Net(nn.Module):
    def __init__(self, kind):
        super().__init__(); self.kind = kind
        if kind == "cnn":
            self.body = nn.Sequential(nn.Conv1d(3, 16, 3, padding=1), nn.ReLU(), nn.Conv1d(16, 16, 3, padding=1), nn.ReLU()); n = 16 * T
        elif kind == "gru":
            self.body = nn.GRU(3, 24, batch_first=True); n = 24
        else:
            self.inp = nn.Linear(3, 24); self.pos = nn.Parameter(torch.zeros(T, 24))
            self.body = nn.TransformerEncoder(nn.TransformerEncoderLayer(24, 4, 48, 0.0, batch_first=True), 1); n = 24
        self.out = nn.Linear(n, 1)
    def forward(self, x):  # predicts the change from the last moisture value
        if self.kind == "cnn": z = self.body(x.transpose(1, 2)).flatten(1)
        elif self.kind == "gru": z = self.body(x)[0][:, -1]
        else: z = self.body(self.inp(x) + self.pos)[:, -1]
        return x[:, -1, 0] + self.out(z)[:, 0]

class LSTMAE(nn.Module):
    def __init__(self):
        super().__init__(); self.enc = nn.LSTM(3, 16, batch_first=True); self.dec = nn.LSTM(16, 16, batch_first=True); self.out = nn.Linear(16, 3)
    def forward(self, x):
        z = self.enc(x)[1][0][-1]
        return self.out(self.dec(z[:, None].repeat(1, x.shape[1], 1))[0])

FORECASTERS = ("cnn", "gru", "transformer", "lstm")
CLASSIFIERS = ("xgboost", "random_forest", "gradient_boosting", "logistic_regression", "svm")

class LSTMSeq(nn.Module):
    """Predicts the next H moisture readings at once (the forecast curve)."""
    def __init__(self):
        super().__init__(); self.body = nn.LSTM(3, 32, batch_first=True); self.out = nn.Linear(32, H)
    def forward(self, x):
        return x[:, -1:, 0] + self.out(self.body(x)[0][:, -1])

def curves(d):
    return np.stack([d[i+T:i+T+H, 0] for i in dry_spans(d)])

def norm(X): return torch.from_numpy((X / SCALE).astype(np.float32))

def fit(net, x, y, epochs=8):
    opt = torch.optim.Adam(net.parameters(), 0.005)
    for _ in range(epochs):
        for b in torch.randperm(len(x)).split(128):
            opt.zero_grad(); nn.functional.mse_loss(net(x[b]), y[b]).backward(); opt.step()
    return net.eval()

def ae_error(net, x):
    # each window is centred so the autoencoder judges shape, not level
    c = x - x.mean(1, keepdim=True)
    with torch.no_grad(): return ((net(c) - c) ** 2).mean((1, 2)).numpy()

def train():
    torch.manual_seed(0)
    (X, y), (Xv, yv) = windows(simulate(1)), windows(simulate(2))  # separate test series
    last, lastv = X[:, -1], Xv[:, -1]
    lab, labv = (y < 35).astype(int), (yv < 35).astype(int)
    metrics = {"data": "simulated", "classification_f1": {}, "forecast_mae": {"baseline_last_value": float(mae(yv, lastv[:, 0]))}}
    metrics["classification_accuracy"], metrics["confusion"] = {}, {}
    ml = {"xgboost": XGBClassifier(n_estimators=80, max_depth=3),
          "random_forest": RandomForestClassifier(60, max_depth=6, random_state=0),
          "gradient_boosting": GradientBoostingClassifier(n_estimators=80, max_depth=3, random_state=0),
          "logistic_regression": make_pipeline(StandardScaler(), LogisticRegression()),
          "svm": make_pipeline(StandardScaler(), SVC(probability=True, random_state=0))}
    for k, m in ml.items():
        m.fit(last, lab); p = m.predict(lastv)
        metrics["classification_f1"][k] = float(f1_score(labv, p))
        metrics["classification_accuracy"][k] = float(accuracy_score(labv, p))
        metrics["confusion"][k] = confusion_matrix(labv, p).tolist()
    metrics["feature_importance"] = dict(zip(("moisture", "temperature", "humidity"), map(float, ml["random_forest"].feature_importances_)))
    ml["iforest"] = IsolationForest(contamination=0.01, random_state=0).fit(last)
    joblib.dump(ml, HERE / "ml.joblib", compress=3)
    state = {}
    for k in ("cnn", "gru", "transformer"):
        net = fit(Net(k), norm(X), torch.from_numpy(y / 100))
        with torch.no_grad(): metrics["forecast_mae"][k] = float(mae(yv, net(norm(Xv)).numpy() * 100))
        state[k] = net.state_dict()
    net = fit(LSTMSeq(), norm(X), torch.from_numpy(curves(simulate(1)) / 100), epochs=20)
    with torch.no_grad(): pv = net(norm(Xv)).numpy() * 100
    metrics["forecast_mae"]["lstm"] = float(mae(yv, pv[:, -1]))
    metrics["test_sample"] = {"actual": [round(float(v), 1) for v in yv[200:290]], "predicted": [round(float(v), 1) for v in pv[200:290, -1]]}
    state["lstm"] = net.state_dict()
    x = norm(X); c = x - x.mean(1, keepdim=True)
    ae = LSTMAE(); opt = torch.optim.Adam(ae.parameters(), 0.01)
    for _ in range(8):
        for b in torch.randperm(len(c)).split(128):
            opt.zero_grad(); nn.functional.mse_loss(ae(c[b]), c[b]).backward(); opt.step()
    state["ae"] = ae.eval().state_dict(); state["threshold"] = float(np.quantile(ae_error(ae, x), 0.99))
    torch.save(state, HERE / "dl.pt")
    (HERE / "suite_metrics.json").write_text(json.dumps(metrics, indent=2))
    return metrics

app = FastAPI(); cache = {}; lock = threading.Lock()

def load_models():
    s = torch.load(HERE / "dl.pt", weights_only=True)
    out = {}
    for k in (*FORECASTERS, "ae"):
        net = LSTMAE() if k == "ae" else LSTMSeq() if k == "lstm" else Net(k); net.load_state_dict(s[k]); out[k] = net.eval()
    out.update(joblib.load(HERE / "ml.joblib"), threshold=s["threshold"], metrics=json.loads((HERE / "suite_metrics.json").read_text()))
    return out

def models():
    with lock:  # one load or retrain at a time; other requests wait for it
        if not cache:
            try:
                cache.update(load_models())
            except Exception as e:  # missing files, or saved by a different library version
                print(f"Saved models could not be loaded ({e}). Training again, about a minute...", flush=True)
                train(); cache.update(load_models())
                print("Training finished.", flush=True)
    return cache

@app.on_event("startup")
def warm_up():  # load in the background so the first page view is quick
    threading.Thread(target=models, daemon=True).start()

@app.post("/analyze")
def analyze(body: dict):
    try:
        d = np.array(body["history"], np.float32); assert d.shape == (T, 3) and np.isfinite(d).all()
    except Exception:
        raise HTTPException(400, f"history must be {T} rows of [moisture, temp, humidity]")
    m = models()
    x, last = norm(d[None]), d[-1:]
    pct = lambda v: round(min(100.0, max(0.0, float(v) * 100)), 1)
    with torch.no_grad():
        curve = [pct(v) for v in m["lstm"](x)[0]]
        fc = {k: pct(m[k](x)[0]) for k in ("cnn", "gru", "transformer")}
    fc["lstm"] = curve[-1]
    return {"forecast": fc, "curve": curve,
            "dry_risk": {k: round(float(m[k].predict_proba(last)[0, 1]), 3) for k in CLASSIFIERS},
            "anomaly": {"isolation_forest": bool(m["iforest"].predict(last)[0] == -1), "lstm_autoencoder": bool(ae_error(m["ae"], x)[0] > m["threshold"])}}

@app.get("/metrics")
def metrics():
    return models()["metrics"]

if __name__ == "__main__":
    out = train(); out.pop("test_sample")
    print(json.dumps(out, indent=2))
