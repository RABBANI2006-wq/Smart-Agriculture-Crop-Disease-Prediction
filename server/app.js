const express = require('express'), mongoose = require('mongoose'), path = require('path'), fs = require('fs');
const ai = require('./ai');
const Scan = mongoose.model('Scan', new mongoose.Schema({ label: String, confidence: Number }, { timestamps: true }));
const zones = ['North', 'East', 'South', 'West'].map((n, i) => ({ name: n, moisture: 30 + i * 12, temp: 30, humidity: 60 }));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fresh = (z) => Date.now() - (z.at || 0) < 30000;
const view = () => zones.map((z) => ({ ...z, source: fresh(z) ? 'sensor' : 'simulated', need: ai.irrigation(z.moisture, z.temp, z.humidity) }));
const KEEP = 60;
const history = {}; // last 60 readings per zone
const past = (z) => Array.from({ length: KEEP }, (_, i) => [Math.round(clamp(z.moisture + (KEEP - 1 - i) * 0.35 + Math.sin(i / 3) * 1.2, 0, 100)), z.temp, z.humidity]); // simulated warm-up
const record = (z) => { const h = (history[z.name] ||= past(z)); h.push([z.moisture, z.temp, z.humidity]); h.shift(); };
zones.forEach(record);
const ML = () => process.env.ML_URL || 'http://127.0.0.1:' + (process.env.ML_PORT || 8765);
async function ml(path, body) {
  const r = await fetch(ML() + path, { ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error();
  return r.json();
}
// Used only while Python is unavailable: a straight-line drying trend plus the built-in logistic regression.
function backup(z) {
  const h = history[z.name].slice(-24).map((x) => x[0]);
  const drops = h.slice(1).map((v, i) => h[i] - v).filter((d) => d >= 0);
  const rate = drops.reduce((s, d) => s + d, 0) / (drops.length || 1);
  const curve = Array.from({ length: 6 }, (_, i) => Math.round(clamp(z.moisture - rate * (i + 1), 0, 100) * 10) / 10);
  return { backup: true, curve, forecast: { trend: curve[5] }, dry_risk: { logistic_regression: ai.irrigation(z.moisture, z.temp, z.humidity) }, anomaly: null };
}
const analyze = (z) => ml('/analyze', { history: history[z.name].slice(-24) }).catch(() => backup(z));
function irrigate(z) { z.moisture = 70; record(z); }
function tick() { // simulated sensors
  for (const z of zones) {
    if (fresh(z)) { record(z); continue; }
    z.moisture = Math.round(clamp(z.moisture - 1 + Math.random(), 12, 78));
    z.temp = Math.round(clamp(z.temp + Math.random() * 2 - 1, 18, 42));
    z.humidity = Math.round(clamp(z.humidity + Math.random() * 4 - 2, 25, 90));
    record(z);
  }
}
const app = express();
app.use(express.json({ limit: '200kb' }));
const wrap = (f) => (req, res, next) => Promise.resolve(f(req, res)).catch(next);
app.get('/api/field', (_q, res) => res.json({ zones: view(), accuracy: ai.M.accuracy }));
app.post('/api/water/:name', (req, res) => {
  const z = zones.find((x) => x.name === req.params.name);
  if (!z) return res.status(404).json({ error: 'Unknown zone' });
  irrigate(z); res.json(view());
});
app.post('/api/sensor/:name', (req, res) => { // real hardware, e.g. ESP32
  const z = zones.find((x) => x.name === req.params.name), { moisture, temp, humidity } = req.body || {};
  const ok = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
  if (!z) return res.status(404).json({ error: 'Unknown zone' });
  if (!ok(moisture, 0, 100) || !ok(temp, -20, 60) || !ok(humidity, 0, 100)) return res.status(400).json({ error: 'Send numeric moisture, temp, humidity' });
  Object.assign(z, { moisture, temp, humidity, at: Date.now() }); record(z); res.json({ ok: true });
});
app.post('/api/predict', wrap(async (req, res) => {
  const p = req.body?.pixels;
  if (!Array.isArray(p) || p.length !== 12288 || !p.every((v) => v >= 0 && v <= 255)) return res.status(400).json({ error: 'Send 64x64 RGB pixels' });
  const r = ai.predictLeaf(p), sure = r.confidence >= 0.7;
  if (sure) await Scan.create(r);
  res.json({ ...r, sure, advice: sure ? ai.ADVICE[r.label] : 'Not sure. Use a clear, close photo of one tomato leaf.' });
}));
app.get('/api/history', (_q, res) => res.json(Object.fromEntries(zones.map((z) => [z.name, history[z.name].map((x) => x[0])]))));
app.get('/api/metrics', wrap(async (_q, res) => {
  try { res.json(await ml('/metrics')); }
  catch { res.json({ ...JSON.parse(fs.readFileSync(path.join(__dirname, '../ml/suite_metrics.json'))), saved: true }); }
}));
app.get('/api/model-status', (_q, res) => res.json({ error: app.locals.mlError || '' }));
app.get('/api/insights/:name', wrap(async (req, res) => {
  const z = zones.find((x) => x.name === req.params.name);
  if (!z) return res.status(404).json({ error: 'Unknown zone' });
  res.json({ ...(await analyze(z)), history: history[z.name].slice(-24).map((x) => x[0]) });
}));
app.get('/api/scans', wrap(async (_q, res) => res.json(await Scan.find().sort('-createdAt').limit(5))));
app.post('/api/chat', wrap(async (req, res) => {
  const msg = String(req.body?.message || '').slice(0, 200);
  const cmd = /^\s*(?:please\s+)?(?:irrigate|water)\s+(?:the\s+)?(north|east|south|west)\b/i.exec(msg);
  if (cmd) {
    const z = zones.find((x) => x.name.toLowerCase() === cmd[1].toLowerCase());
    irrigate(z);
    return res.json({ reply: `Done. The ${z.name} sprinkler is running (simulated) and moisture is now ${z.moisture}%.`, watered: z.name });
  }
  if (/forecast|predict|anomal|unusual|risk/i.test(msg) && !/weather|rain/i.test(msg)) {
    const rows = await Promise.all(zones.map(async (z) => ({ z, a: await analyze(z) })));
    return res.json({ reply: rows.map(({ z, a }) => a.backup
      ? `${z.name}: ${z.moisture}% now, trend estimate ${a.curve[5]}% in 6 readings (backup mode).`
      : `${z.name}: ${z.moisture}% now, LSTM expects ${a.forecast.lstm}% in 6 readings, XGBoost dry risk ${Math.round(a.dry_risk.xgboost * 100)}%${a.anomaly.isolation_forest || a.anomaly.lstm_autoencoder ? ', unusual reading' : ''}.`).join('\n') });
  }
  res.json({ reply: ai.reply(msg, view()) });
}));
app.use(express.static(path.join(__dirname, '../dist')));
app.use((e, _q, res, _n) => res.status(e.status || 500).json({ error: e.status ? 'Bad request' : 'Server error' }));
module.exports = { app, tick };
