import { useEffect, useState } from 'react';
import ChartBox from './Chart.jsx';
import { api, ZONES, CROPS, COLORS } from './api.js';

export const NAMES = { cnn: '1D CNN', gru: 'GRU', transformer: 'Transformer', lstm: 'LSTM', xgboost: 'XGBoost', random_forest: 'Random Forest', gradient_boosting: 'Gradient Boosting', logistic_regression: 'Logistic Regression', svm: 'SVM', baseline_last_value: 'No-change baseline', trend: 'Trend estimate' };
const DRY = 35, PAST = 36, AHEAD = 6;

// Dashed "dry" threshold and a "now" divider with a tinted forecast area.
const guides = {
  id: 'guides',
  beforeDatasetsDraw({ ctx, chartArea: a, scales: { x, y } }) {
    const now = x.getPixelForValue(PAST - 1), dry = y.getPixelForValue(DRY);
    ctx.save();
    ctx.fillStyle = '#f3f1ff'; ctx.fillRect(now, a.top, a.right - now, a.bottom - a.top);
    ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#d93a3b'; ctx.beginPath(); ctx.moveTo(a.left, dry); ctx.lineTo(a.right, dry); ctx.stroke();
    ctx.strokeStyle = '#8d86b8'; ctx.beginPath(); ctx.moveTo(now, a.top); ctx.lineTo(now, a.bottom); ctx.stroke();
    ctx.font = '600 11px Manrope, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillRect(a.left + 2, dry - 20, 92, 16); ctx.fillStyle = '#b42c2d'; ctx.fillText(`Dry below ${DRY}%`, a.left + 6, dry - 8);
    ctx.fillStyle = '#5a4fb0'; ctx.fillText('Forecast', now + 6, a.top + 14);
    ctx.restore();
  },
};

export function useModels() {
  const [rows, setRows] = useState({}), [history, setHistory] = useState(), [metrics, setMetrics] = useState(), [online, setOnline] = useState(null), [reason, setReason] = useState('');
  useEffect(() => {
    let on = true, have = '';
    const load = async () => {
      api('/history').then((h) => on && setHistory(h)).catch(() => {});
      try {
        const all = await Promise.all(ZONES.map((z) => api('/insights/' + z)));
        if (!on) return;
        const live = !all.some((r) => r.backup);
        setRows(Object.fromEntries(ZONES.map((z, i) => [z, all[i]]))); setOnline(live);
        const want = live ? 'live' : 'saved';
        if (have !== want) { const m = await api('/metrics'); have = want; if (on) setMetrics(m); }
        const s = live ? { error: '' } : await api('/model-status'); if (on) setReason(s.error);
      } catch { if (on) { setRows({}); setOnline(false); } }
    };
    load(); const t = setInterval(load, 3000);
    return () => { on = false; clearInterval(t); };
  }, []);
  return { rows, history, metrics, online, reason };
}

export function Trend({ history, rows }) {
  const [table, setTable] = useState(false);
  if (!history) return <section className="card wide4"><h2>Soil moisture trend</h2><p>Loading readings…</p></section>;
  const labels = [...Array.from({ length: PAST }, (_, i) => (i === PAST - 1 ? 'now' : `-${(PAST - 1 - i) * 3}s`)), ...Array.from({ length: AHEAD }, (_, i) => `+${(i + 1) * 3}s`)];
  const line = (z, data, extra) => ({ data, borderColor: COLORS[z], backgroundColor: COLORS[z], borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, tension: 0.3, ...extra });
  const datasets = ZONES.flatMap((z) => {
    const past = history[z].slice(-PAST), curve = rows[z]?.curve;
    return [
      line(z, past, { label: `${z} (${CROPS[z]})` }),
      line(z, curve ? [...Array(PAST - 1).fill(null), past.at(-1), ...curve] : [], { label: `${z} forecast`, borderDash: [6, 4] }),
    ];
  });
  const options = {
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'top', align: 'end', labels: { filter: (i) => !i.text.endsWith('forecast') } },
      tooltip: { filter: (i) => i.label === 'now' ? !i.dataset.label.endsWith('forecast') : true, callbacks: { label: (i) => ` ${i.dataset.label}: ${i.formattedValue}%` } } },
    scales: { y: { min: 0, max: 100, ticks: { stepSize: 25, callback: (v) => v + '%' }, title: { display: true, text: 'Soil moisture' } },
      x: { grid: { display: false }, ticks: { maxTicksLimit: 12, maxRotation: 0 } } },
  };
  return <section className="card wide4" id="charts"><div className="row"><div><h2>Soil moisture trend and forecast</h2><p className="muted">Solid lines are readings. Dashed lines are the {rows.North?.backup ? 'backup trend estimate' : 'LSTM forecast'} for the next 6 readings if nobody irrigates.</p></div>
    <button className="ghost" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</button></div>
    {table ? <div className="scroll"><table><thead><tr><th>Zone</th><th>Now</th>{Array.from({ length: AHEAD }, (_, i) => <th key={i}>+{(i + 1) * 3}s</th>)}</tr></thead>
      <tbody>{ZONES.map((z) => <tr key={z}><td>{z}</td><td>{history[z].at(-1)}%</td>{Array.from({ length: AHEAD }, (_, i) => <td key={i}>{rows[z] ? rows[z].curve[i] + '%' : '-'}</td>)}</tr>)}</tbody></table></div>
      : <ChartBox type="line" height={330} data={{ labels, datasets }} options={options} plugins={[guides]} label="Soil moisture history and forecast for four zones" />}
  </section>;
}

export function Predictions({ rows, online, reason }) {
  return <section id="predictions"><h2 className="title">AI predictions</h2>
    {online === false && <p className="note"><b>Backup mode:</b> showing a trend estimate and the built-in logistic regression, not the Python models.{reason && <> Python says: <code>{reason}</code></>}</p>}
    <div className="grid">{ZONES.map((z) => {
        const r = rows[z];
        if (!r) return <article className="card pred" key={z}><h3>{z}</h3><p>Loading…</p></article>;
        const risk = Object.values(r.dry_risk), avg = Math.round((risk.reduce((a, b) => a + b, 0) / risk.length) * 100);
        const odd = r.anomaly && (r.anomaly.isolation_forest || r.anomaly.lstm_autoencoder);
        const state = avg >= 60 ? ['bad', '▲ Irrigate soon'] : avg >= 30 ? ['mid', '● Watch'] : ['good', '✓ Healthy'];
        return <article className="card pred" key={z} style={{ '--zone': COLORS[z] }}>
          <div className="row"><h3>{z} <small>{CROPS[z]}</small></h3><span className={'tag ' + state[0]}>{state[1]}</span></div>
          <div className="ring" style={{ '--p': avg }}><b>{avg}%</b><small>dry risk</small></div>
          <dl>{Object.entries(r.forecast).map(([k, v]) => <div key={k}><dt>{NAMES[k]}</dt><dd>{v}%</dd></div>)}</dl>
          <p className="muted">{!r.anomaly ? 'Anomaly check needs Python' : odd ? '▲ Unusual sensor reading' : '✓ Sensor reading normal'}</p></article>;
      })}</div>
  </section>;
}

const bar = (scores, color, max, unit) => ({
  data: { labels: Object.keys(scores).map((k) => NAMES[k]), datasets: [{ data: Object.values(scores), backgroundColor: Object.keys(scores).map((k) => (k === 'baseline_last_value' ? '#aab0c4' : color)), borderRadius: 6, borderSkipped: 'start', maxBarThickness: 22 }] },
  options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (i) => ` ${i.raw.toFixed(2)}${unit}` } } }, scales: { x: { min: 0, max, ticks: { callback: (v) => v + unit } }, y: { grid: { display: false } } } },
});

export function Models({ metrics }) {
  if (!metrics) return null;
  const mae = bar(metrics.forecast_mae, '#6a4ce2', undefined, '%');
  const f1 = bar(Object.fromEntries(Object.entries(metrics.classification_f1).map(([k, v]) => [k, v * 100])), '#008a17', 100, '%');
  const imp = bar(Object.fromEntries(Object.entries(metrics.feature_importance).map(([k, v]) => [k, v * 100])), '#257de0', 100, '%');
  imp.data.labels = ['Moisture', 'Temperature', 'Humidity'];
  const s = metrics.test_sample;
  const test = { labels: s.actual.map((_, i) => i + 1), datasets: [
    { label: 'Actual', data: s.actual, borderColor: '#257de0', backgroundColor: '#257de0', borderWidth: 2, pointRadius: 0 },
    { label: 'LSTM predicted', data: s.predicted, borderColor: '#f47230', backgroundColor: '#f47230', borderWidth: 2, pointRadius: 0 }] };
  const [best] = Object.entries(metrics.classification_f1).sort((a, b) => b[1] - a[1])[0];
  const [[tn, fp], [fn, tp]] = metrics.confusion[best];
  return <section id="models"><h2 className="title">Model performance <small>Deep learning and machine learning in Python, tested on simulated data{metrics.saved ? '. Saved scores from the last training run' : ''}</small></h2>
    <div className="grid">
      <div className="card wide"><h2>Forecast error (deep learning)</h2><p className="muted">Mean absolute error, lower is better.</p><ChartBox type="bar" {...mae} label="Forecast error by model" /></div>
      <div className="card wide"><h2>Dry-soil classifiers (machine learning)</h2><p className="muted">F1 score, higher is better.</p><ChartBox type="bar" {...f1} label="F1 score by classifier" /></div>
      <div className="card wide4"><h2>LSTM: actual vs predicted</h2><p className="muted">Moisture 6 readings ahead on a separate test series, between irrigations.</p>
        <ChartBox type="line" data={test} options={{ interaction: { mode: 'index', intersect: false }, plugins: { legend: { align: 'end' } }, scales: { x: { grid: { display: false }, title: { display: true, text: 'Test reading' } }, y: { ticks: { callback: (v) => v + '%' } } } }} label="Actual and predicted moisture" /></div>
      <div className="card wide"><h2>What drives dry risk</h2><p className="muted">Random Forest feature importance.</p><ChartBox type="bar" height={170} {...imp} label="Feature importance" /></div>
      <div className="card wide"><h2>Confusion matrix: {NAMES[best]}</h2><p className="muted">Best F1 score. Rows are the truth.</p>
        <table className="matrix"><thead><tr><th /><th>Predicted wet</th><th>Predicted dry</th></tr></thead><tbody>
          <tr><th>Actually wet</th><td className="hit">{tn}</td><td>{fp}</td></tr><tr><th>Actually dry</th><td>{fn}</td><td className="hit">{tp}</td></tr></tbody></table></div>
    </div></section>;
}
