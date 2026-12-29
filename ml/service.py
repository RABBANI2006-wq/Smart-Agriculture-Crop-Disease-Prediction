import base64, io, json, joblib, torch
from fastapi import FastAPI, HTTPException
from PIL import Image
from model import CNN, CLASSES, load
net = CNN(); net.load_state_dict(torch.load("cnn.pt", weights_only=True)); net.eval()
rf = joblib.load("irrigation.joblib")
app = FastAPI()
@app.post("/disease")
def disease(body: dict):
    try:
        img = Image.open(io.BytesIO(base64.b64decode(body["image"]))); x = load(img)[None]
    except Exception:
        raise HTTPException(400, "Not a readable image")
    with torch.no_grad(): p = net(x).softmax(1)[0]
    i = int(p.argmax())
    return {"disease": CLASSES[i], "confidence": round(float(p[i]), 3)}
@app.post("/irrigation")
def irrigation(s: dict):
    return {"irrigate": bool(rf.predict([[s["moisture"], s["temperature"], s["humidity"]]])[0])}
@app.get("/metrics")
def metrics(): return json.load(open("metrics.json"))
