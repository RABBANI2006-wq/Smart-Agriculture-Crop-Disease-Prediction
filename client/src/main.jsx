import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import Farm from './Farm.jsx';
import Panels from './Panels.jsx';
import Photos from './Photos.jsx';
import Chat, { sky } from './Chat.jsx';
import ChartBox from './Chart.jsx';
import Hero3D from './Hero3D.jsx';
import { Trend, Predictions, Models, useModels } from './Analytics.jsx';
import { api, CROPS, COLORS } from './api.js';

function Scan() {
  const [img, setImg] = useState(), [res, setRes] = useState();
  const pick = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setImg(URL.createObjectURL(file)); setRes({ busy: true });
    try {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); g.drawImage(await createImageBitmap(file, { resizeWidth: 64, resizeHeight: 64, resizeQuality: 'high' }), 0, 0);
      setRes(await api('/predict', { pixels: [...g.getImageData(0, 0, 64, 64).data].filter((_, i) => i % 4 !== 3) }));
    } catch { setRes({ error: 'Could not read that image.' }); }
  };
  return <section className="card"><h2>Leaf scan</h2><label className="btn">Choose tomato leaf photo<input type="file" accept="image/*" onChange={pick} hidden /></label>
    {img && <img src={img} alt="Selected leaf" />}
    {res && (res.busy ? <p>Analysing…</p> : res.error ? <p>{res.error}</p> : <p><b>{res.sure ? res.label.replace('_', ' ') : 'Uncertain'}</b> ({(res.confidence * 100).toFixed(1)}%)<br />{res.advice}</p>)}</section>;
}

function Weather({ weather, setWeather }) {
  const [city, setCity] = useState(''), [spot, setSpot] = useState({ name: 'New Delhi', latitude: 28.61, longitude: 77.21 }), [msg, setMsg] = useState('');
  useEffect(() => {
    let on = true;
    const load = () => fetch(`https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude}&longitude=${spot.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&hourly=temperature_2m,precipitation_probability&forecast_hours=24&timezone=auto`)
      .then((r) => r.json()).then((d) => { if (on && d.current) { setWeather({ ...d, name: spot.name }); setMsg(''); } }).catch(() => on && setMsg('Weather is unavailable. Check your connection.'));
    load(); const t = setInterval(load, 600000);
    return () => { on = false; clearInterval(t); };
  }, [spot]);
  const find = async (e) => {
    e.preventDefault(); if (!city.trim()) return;
    try {
      const hit = (await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`)).json()).results?.[0];
      hit ? setSpot(hit) : setMsg('No town found with that name.');
    } catch { setMsg('Search failed. Check your connection.'); }
  };
  const hours = weather?.hourly.time.map((x) => x.slice(11)) || [];
  const scales = { x: { grid: { display: false }, ticks: { maxTicksLimit: 8, maxRotation: 0 } } };
  return <section className="card" id="weather"><div className="row"><h2>Live weather{weather && ` in ${weather.name}`}</h2>
    <form onSubmit={find}><input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your town" aria-label="Town" /><button className="btn">Show</button></form></div>
    {msg && <p>{msg}</p>}{!weather ? <p>Loading…</p> : <><div className="now"><strong>{weather.current.temperature_2m}°</strong><span>{sky(weather.current.weather_code)}<br />{weather.current.relative_humidity_2m}% humidity, {weather.current.wind_speed_10m} km/h wind</span></div>
      <div className="two"><div><h3>Temperature, next 24 hours</h3><ChartBox type="line" height={200} label="Temperature forecast"
        data={{ labels: hours, datasets: [{ data: weather.hourly.temperature_2m, borderColor: '#f47230', backgroundColor: '#f4723022', fill: true, tension: 0.35, pointRadius: 0, borderWidth: 2.5 }] }}
        options={{ interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (i) => ` ${i.raw} °C` } } }, scales: { ...scales, y: { ticks: { callback: (v) => v + '°' } } } }} /></div>
      <div><h3>Chance of rain</h3><ChartBox type="bar" height={200} label="Rain chance forecast"
        data={{ labels: hours, datasets: [{ data: weather.hourly.precipitation_probability, backgroundColor: '#257de0', borderRadius: 4 }] }}
        options={{ interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (i) => ` ${i.raw}% rain` } } }, scales: { ...scales, y: { min: 0, max: 100, ticks: { callback: (v) => v + '%' } } } }} /></div></div>
      <p className="muted">Data from Open-Meteo.</p></>}</section>;
}

const NAV = [['overview', '🏠', 'Overview'], ['field', '🌾', '3D field'], ['charts', '📈', 'Charts'], ['predictions', '🔮', 'Predictions'], ['models', '🧠', 'ML and DL'], ['weather', '🌦️', 'Weather'], ['scan', '🍃', 'Leaf scan'], ['photos', '📷', 'Farm photos']];

function App() {
  const [data, setData] = useState({ zones: [] }), [watering, setWatering] = useState(), [online, setOnline] = useState(true), [weather, setWeather] = useState(), [chat, setChat] = useState(false);
  const ml = useModels();
  const load = () => api('/field').then((d) => { setData(d); setOnline(true); }).catch(() => setOnline(false));
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, []);
  const spray = (name) => { setWatering(name); load(); setTimeout(() => setWatering(), 4000); };
  const water = (name) => api('/water/' + name, {}).then(() => spray(name)).catch(() => setOnline(false));
  useEffect(() => { // cards rise into view while scrolling
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: 0.08 });
    const t = setTimeout(() => document.querySelectorAll('main .card:not(.in)').forEach((el) => { el.classList.add('reveal'); seen.observe(el); }), 100);
    return () => { clearTimeout(t); seen.disconnect(); };
  }, [data.zones.length, ml.online, !!ml.metrics, !!weather]);
  const z = data.zones, dry = z.filter((x) => x.need > 0.5);
  const avg = (k) => (z.length ? Math.round(z.reduce((s, x) => s + x[k], 0) / z.length) : '-');
  const stats = [['💧', 'Average moisture', avg('moisture') + '%', 'blue'], ['🌡️', 'Average temperature', avg('temp') + ' °C', 'orange'], ['☁️', 'Average humidity', avg('humidity') + '%', 'teal'], ['🚿', 'Zones needing water', z.length ? dry.length : '-', 'pink']];
  return <><nav><b><img src="/favicon.svg" alt="" />AgriSense</b>{NAV.map(([id, icon, name]) => <a key={id} href={'#' + id}><span aria-hidden="true">{icon}</span>{name}</a>)}<button onClick={() => setChat(true)}><span aria-hidden="true">🤖</span>Assistant</button><span className={online ? 'live' : 'live off'}>{online ? 'Updating every 3 seconds' : 'Server offline'}</span></nav>
    <main>
      <header className="banner" id="overview"><i /><i /><i /><Hero3D /><p>Smart farm control room</p><h1>{!z.length ? 'Connecting to your farm' : dry.length ? `${dry.map((x) => x.name).join(' and ')} ${dry.length > 1 ? 'need' : 'needs'} water` : 'All four zones are well watered'}</h1>
        <button onClick={() => setChat(true)}>Ask the assistant</button></header>
      <div className="grid stats">{stats.map(([icon, name, value, tone]) => <article className={'stat ' + tone} key={name}><span aria-hidden="true">{icon}</span><small>{name}</small><strong>{value}</strong></article>)}</div>
      <section className="view" id="field"><Farm zones={z} watering={watering} />
        <div className="grid zones">{z.map((x) => <article className={'card' + (x.need > 0.5 ? ' warn' : '')} style={{ '--zone': COLORS[x.name] }} key={x.name}><div className="row"><h3>{x.name} <small>{CROPS[x.name]}</small></h3><strong>{x.moisture}%</strong></div><div className="level"><i style={{ width: x.moisture + '%' }} /></div>
          <small>{x.temp} °C, {x.humidity}% RH, {x.source}</small><button className="btn" onClick={() => water(x.name)}>{watering === x.name ? 'Watering…' : 'Irrigate'}</button></article>)}</div></section>
      <Trend history={ml.history} rows={ml.rows} />
      <Panels zones={z} watering={watering} online={online} models={ml.online} />
      <Predictions rows={ml.rows} online={ml.online} reason={ml.reason} />
      <Models metrics={ml.metrics} />
      <Weather weather={weather} setWeather={setWeather} />
      <div id="scan"><Scan /></div>
      <Photos />
    </main>
    <Chat weather={weather} open={chat} setOpen={setChat} onWatered={spray} /></>;
}
createRoot(document.getElementById('root')).render(<App />);
