// Needs MongoDB and the ML service running. Uses its own test database.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), mongoose = require('mongoose');
const app = require('./app');
test('server, database and ML integration', async t => {
  await mongoose.connect('mongodb://127.0.0.1:27017/smart_agri_test');
  const s = app.listen(0), base = `http://127.0.0.1:${s.address().port}/api`;
  const post = (p, b) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  t.after(async () => { s.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  for (const name of ['healthy', 'Early_blight', 'Late_blight']) await t.test('detects ' + name, async () => {
    const r = await (await post('/scan', { image: fs.readFileSync(`${__dirname}/../samples/${name}.jpg`, 'base64') })).json();
    assert.equal(r.disease, name);
  });
  await t.test('dry soil needs water', async () => assert.equal((await (await post('/readings', { moisture: 12, temperature: 40, humidity: 30 })).json()).irrigate, true));
  await t.test('wet soil does not', async () => assert.equal((await (await post('/readings', { moisture: 78, temperature: 20, humidity: 90 })).json()).irrigate, false));
  await t.test('rejects bad input', async () => {
    assert.equal((await post('/scan', {})).status, 400);
    assert.equal((await post('/scan', { image: 'abcd' })).status, 400);
    assert.equal((await post('/readings', {})).status, 400);
  });
  await t.test('dashboard returns saved data', async () => assert.equal((await (await fetch(base + '/dashboard')).json()).scans.length, 3));
});
