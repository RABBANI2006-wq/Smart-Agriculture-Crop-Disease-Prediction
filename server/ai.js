const M = require('./model/model.json');
const conv = ({ d, c, n }, { weight: W, bias: B }) => {
  const out = new Float32Array(W.length * n * n);
  W.forEach((f, o) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = B[o];
    for (let i = 0; i < c; i++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const Y = y + a, X = x + b;
      if (Y >= 0 && Y < n && X >= 0 && X < n) s += f[i][a + 1][b + 1] * d[(i * n + Y) * n + X];
    }
    out[(o * n + y) * n + x] = s;
  } });
  return { d: out, c: W.length, n };
};
function predictLeaf(px) { // 64*64*3 RGB values, 0-255
  let t = { d: new Float32Array(12288), c: 3, n: 64 };
  px.forEach((v, i) => { t.d[(i % 3) * 4096 + Math.floor(i / 3)] = v / 255 - 0.5; });
  for (let l = 0; l < 6; l += 2) {
    t = conv(t, M.layers[l]);
    const b = M.layers[l + 1], h = t.n / 2, out = new Float32Array(t.c * h * h).fill(0);
    for (let c = 0; c < t.c; c++) for (let y = 0; y < t.n; y++) for (let x = 0; x < t.n; x++) {
      const raw = (t.d[(c * t.n + y) * t.n + x] - b.running_mean[c]) / Math.sqrt(b.running_var[c] + 1e-5);
      const v = Math.max(0, raw * b.weight[c] + b.bias[c]), k = (c * h + (y >> 1)) * h + (x >> 1);
      if (v > out[k]) out[k] = v;
    }
    t = { d: out, c: t.c, n: h };
  }
  const size = t.n * t.n;
  const pooled = Array.from({ length: t.c }, (_, c) => t.d.slice(c * size, (c + 1) * size).reduce((a, v) => a + v) / size);
  const { weight, bias } = M.layers[6];
  const z = weight.map((r, k) => r.reduce((s, w, i) => s + w * pooled[i], bias[k]));
  const e = z.map((v) => Math.exp(v - Math.max(...z))), sum = e.reduce((a, v) => a + v);
  const probs = e.map((v) => v / sum), top = probs.indexOf(Math.max(...probs));
  return { label: M.classes[top], confidence: probs[top], probs };
}
function irrigation(moisture, temp, humidity) {
  const { mean, std, w } = M.irrigation;
  const z = [moisture, temp, humidity].reduce((s, v, i) => s + (w[i] * (v - mean[i])) / std[i], w[3]);
  return 1 / (1 + Math.exp(-z));
}
const ADVICE = {
  healthy: 'No disease sign found. Keep monitoring.',
  Early_blight: 'Remove affected lower leaves, mulch, rotate crops and ask a local agronomist about fungicide.',
  Late_blight: 'Act fast: isolate and destroy infected plants and contact an agronomist.',
  Leaf_Mold: 'Lower humidity, improve airflow and avoid wetting leaves.'
};
function reply(msg, zones) {
  const dry = zones.filter((z) => z.need > 0.5).map((z) => z.name);
  const rules = [
    [/help|what can you/i, 'I can report farm status, say which zone needs water, irrigate a zone ("irrigate North"), give model forecasts and dry risk, explain tomato blight and leaf mould, and read the weather.'],
    [/thank/i, 'You are welcome. Happy farming!'],
    [/pump|sprinkler/i, 'The pump is simulated. Say "irrigate North" (or East, South, West) to run a sprinkler.'],
    [/early\s*blight/i, ADVICE.Early_blight], [/late\s*blight/i, ADVICE.Late_blight], [/(leaf\s*)?mou?ld/i, ADVICE.Leaf_Mold],
    [/water|irrigat|dry|moist/i, dry.length ? `Irrigate: ${dry.join(', ')}.` : 'No zone needs water now.'],
    [/temp|hot|heat/i, zones.map((z) => `${z.name}: ${z.temp}°C`).join('; ')],
    [/humid/i, zones.map((z) => `${z.name}: ${z.humidity}%`).join('; ')],
    [/status|field|zone|farm/i, zones.map((z) => `${z.name}: ${z.moisture}% moisture`).join('; ')],
    [/scan|detect|disease|leaf/i, 'Upload a tomato leaf photo in the Leaf scan panel.'],
    [/\b(hi|hello|hey|namaste)\b/i, 'Hello! Ask about water, field status or blight.']
  ];
  return (rules.find(([r]) => r.test(msg)) || [0, 'I did not get that. Type "help" to see what I can do.'])[1];
}
module.exports = { predictLeaf, irrigation, reply, ADVICE, M };
