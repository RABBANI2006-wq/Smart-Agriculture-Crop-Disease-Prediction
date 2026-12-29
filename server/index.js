const mongoose = require('mongoose'), path = require('path'), { spawn } = require('child_process'), { app, tick } = require('./app');

// Starts the Python ML/DL service with the app. Set ML_URL to use one you run yourself.
function startModels() {
  if (process.env.ML_URL) return;
  const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const child = spawn(py, ['-m', 'uvicorn', 'suite:app', '--port', String(process.env.ML_PORT || 8765), '--log-level', 'warning'], { cwd: path.join(__dirname, '../ml'), stdio: ['ignore', 'inherit', 'pipe'] });
  let tail = '';
  child.stderr.on('data', (d) => { process.stderr.write(d); tail = (tail + d).slice(-2000); });
  const fail = (why) => { app.locals.mlError = why; console.error('Python model service stopped: ' + why); };
  child.on('error', () => fail('Python was not found. Set PYTHON to its full path.'));
  child.on('exit', (code) => code && fail(tail.trim().split('\n').pop() || 'exit code ' + code));
  process.on('exit', () => child.kill());
  ['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => process.exit()));
}

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agri').then(() => {
  startModels();
  setInterval(tick, 3000);
  app.listen(process.env.PORT || 5000, () => console.log('Open http://localhost:' + (process.env.PORT || 5000)));
}).catch((e) => { console.error('Start MongoDB or set MONGO_URI:', e.message); process.exit(1); });
