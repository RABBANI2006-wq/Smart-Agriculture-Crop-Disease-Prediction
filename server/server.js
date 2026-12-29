const mongoose = require('mongoose'), app = require('./app');
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_agri').then(() => {
  app.listen(5000, () => console.log('API on http://localhost:5000'));
  // simulated field sensors, one reading every 3 seconds
  let m = 55;
  setInterval(() => {
    m = m < 20 ? 70 : m - Math.random() * 3;
    fetch('http://127.0.0.1:5000/api/readings', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ moisture: +m.toFixed(1), temperature: +(28 + Math.random() * 6).toFixed(1), humidity: +(55 + Math.random() * 15).toFixed(1) }) }).catch(() => {});
  }, 3000);
}).catch(e => { console.error('Start MongoDB first:', e.message); process.exit(1); });
