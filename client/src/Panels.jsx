import { useEffect, useRef, useState } from 'react';
import ChartBox from './Chart.jsx';
import { ZONES, COLORS } from './api.js';

export default function Panels({ zones, watering, online, models }) {
  const [cam, setCam] = useState(false), [msg, setMsg] = useState(''), [photos, setPhotos] = useState([]), video = useRef(), stream = useRef();
  useEffect(() => () => stream.current?.getTracks().forEach((x) => x.stop()), []);
  const toggle = async () => {
    if (cam) { stream.current.getTracks().forEach((x) => x.stop()); video.current.srcObject = null; return setCam(false); }
    try { stream.current = await navigator.mediaDevices.getUserMedia({ video: true }); video.current.srcObject = stream.current; setCam(true); setMsg(''); }
    catch { setMsg('No camera available, or permission was denied.'); }
  };
  const level = { labels: zones.map((z) => z.name), datasets: [{ data: zones.map((z) => z.moisture), backgroundColor: ZONES.map((z) => COLORS[z]), borderRadius: 8, borderSkipped: 'bottom', maxBarThickness: 46 }] };
  return <div className="grid">
    <section className="card wide"><h2>Moisture right now</h2><ChartBox type="bar" height={220} data={level} label="Current moisture by zone"
      options={{ plugins: { legend: { display: false }, tooltip: { callbacks: { label: (i) => ` ${i.raw}%` } } }, scales: { y: { min: 0, max: 100, ticks: { callback: (v) => v + '%' } }, x: { grid: { display: false } } } }} /></section>
    <section className="card"><h2>Bore pump</h2><div className={'pump' + (watering ? ' run' : '')}><span className="drop" />{watering ? `Running: ${watering}` : 'Standby'}</div><p className="muted">Simulated pump. Press Irrigate on a zone to run it.</p></section>
    <section className="card"><h2>System monitor</h2><table><tbody>{[['Farm server', online], ['Python models', models], ['Camera', cam]].map(([k, v]) => <tr key={k}><td>{k}</td><td><span className={'tag ' + (v ? 'good' : k === 'Python models' ? 'mid' : 'bad')}>{v ? '✓ Online' : k === 'Python models' ? '● Backup mode' : '✕ Offline'}</span></td></tr>)}</tbody></table></section>
    <section className="card wide"><div className="row"><h2>Live camera</h2><button className="btn" onClick={toggle}>{cam ? 'Stop camera' : 'Start camera'}</button></div><video ref={video} autoPlay playsInline muted hidden={!cam} />{!cam && <p className="muted">Point your webcam at a plant or field. Nothing is uploaded.</p>}<p>{msg}</p></section>
    <section className="card wide"><div className="row"><h2>Field photos</h2><label className="btn">Add photos<input type="file" accept="image/*" multiple hidden onChange={(e) => setPhotos((p) => [...p, ...[...e.target.files].map((f) => URL.createObjectURL(f))])} /></label></div>
      <div className="photos">{photos.map((u) => <img key={u} src={u} alt="Field" />)}</div>{!photos.length && <p className="muted">Add your own farm photos. They stay until you refresh.</p>}</section>
  </div>;
}
