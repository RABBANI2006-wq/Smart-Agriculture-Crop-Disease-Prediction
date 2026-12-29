import { useEffect, useRef, useState } from 'react';
import Bot3D from './Bot3D.jsx';
import { api } from './api.js';

export const sky = (c) => (c === 0 ? 'Clear' : c < 4 ? 'Cloudy' : c < 50 ? 'Fog' : c < 70 || (c >= 80 && c < 95) ? 'Rain' : c >= 95 ? 'Storm' : 'Snow');
const QUICK = [['💧', 'Which zone needs water?'], ['📊', 'Farm status'], ['🔮', 'Forecast'], ['🌦️', 'Will it rain?'], ['🍅', 'Late blight help'], ['❓', 'Help']];
const TILES = [['💧', 'Water advice', 'Which zone needs water?'], ['🔮', 'Forecast', 'Forecast'], ['🍅', 'Disease help', 'Late blight help'], ['🌦️', 'Weather', 'Will it rain?']];
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const hello = () => [{ who: 'bot', text: 'Hello, I am Sprout, your farm assistant. Ask about water, forecasts, weather or tomato disease. You can also say "irrigate North".', at: now() }];

export default function Chat({ weather, open, setOpen, onWatered }) {
  const [log, setLog] = useState(hello), [text, setText] = useState(''), [talk, setTalk] = useState(0), [busy, setBusy] = useState(false), [hearing, setHearing] = useState(false), [big, setBig] = useState(false), box = useRef(), input = useRef();
  const Voice = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [log, busy, open]);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  const ask = async (q) => {
    if (!q.trim() || busy) return;
    setText(''); setBusy(true); setLog((l) => [...l, { who: 'me', text: q, at: now() }]);
    let reply;
    if (/weather|rain/i.test(q)) reply = weather ? `${weather.name}: ${sky(weather.current.weather_code)}, ${weather.current.temperature_2m} °C now.\nHighest rain chance in the next 24 hours is ${Math.max(...weather.hourly.precipitation_probability)}%.` : 'Weather has not loaded yet.';
    else try { const r = await api('/chat', { message: q }); reply = r.reply; if (r.watered) onWatered(r.watered); } catch { reply = 'I cannot reach the server.'; }
    setLog((l) => [...l, { who: 'bot', text: reply, at: now() }]); setBusy(false); setTalk((n) => n + 1);
  };
  const listen = () => {
    const v = new Voice(); v.lang = 'en-IN';
    v.onresult = (e) => setText(e.results[0][0].transcript); v.onend = v.onerror = () => setHearing(false);
    setHearing(true); v.start();
  };
  if (!open) return <button className="launcher" onClick={() => setOpen(true)} aria-label="Open the farm assistant"><Bot3D size={88} /><span>Ask Sprout</span></button>;
  return <aside className={'chat' + (big ? ' big' : '')} aria-label="Farm assistant" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
    <header><Bot3D talk={talk} size={96} /><div><h2>Sprout AI</h2><p><i />{busy ? 'Typing…' : 'Online'}</p></div>
      <button onClick={() => setBig(!big)} title={big ? 'Smaller' : 'Larger'} aria-label="Resize chat">⤢</button><button onClick={() => setLog(hello())} title="Clear chat" aria-label="Clear chat">↺</button><button onClick={() => setOpen(false)} title="Close" aria-label="Close chat">✕</button></header>
    <div className="log" ref={box} aria-live="polite">{log.map((m, i) => <div key={i} className={'msg ' + m.who}><p>{m.text}</p><small>{m.at}{m.who === 'bot' && window.speechSynthesis && <button onClick={() => { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(m.text)); setTalk((n) => n + 1); }} aria-label="Read this reply aloud">🔊</button>}</small></div>)}
      {log.length === 1 && <div className="tiles">{TILES.map(([icon, title, q]) => <button key={title} onClick={() => ask(q)}><span aria-hidden="true">{icon}</span>{title}</button>)}</div>}
      {busy && <div className="msg bot"><p className="dots"><i /><i /><i /></p></div>}</div>
    <div className="chips">{QUICK.map(([icon, q]) => <button key={q} onClick={() => ask(q)}><span aria-hidden="true">{icon}</span> {q}</button>)}</div>
    <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
      {Voice && <button type="button" className={'mic' + (hearing ? ' on' : '')} onClick={listen} aria-label="Speak your question">🎤</button>}
      <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about your farm…" aria-label="Question" /><button className="btn" disabled={busy}>Send</button></form>
  </aside>;
}
