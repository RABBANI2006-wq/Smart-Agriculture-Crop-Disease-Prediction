const test = require('node:test'), assert = require('node:assert');
const { app } = require('../server/app');
test('insights route', async (t) => {
  const s = app.listen(0), base = `http://localhost:${s.address().port}/api/insights/`;
  t.after(() => s.close());
  await t.test('unknown zone is 404', async () => assert.equal((await fetch(base + 'Moon')).status, 404));
  await t.test('always returns a forecast', async () => {
    const r = await fetch(base + 'North'); assert.equal(r.status, 200);
    assert.equal((await r.json()).curve.length, 6);
  });
});
test('hardware sensor route validates input', async (t) => {
  const s = app.listen(0), url = `http://localhost:${s.address().port}/api/sensor/North`;
  t.after(() => s.close());
  const post = (b) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  assert.equal((await post({ moisture: 40, temp: 30, humidity: 60 })).status, 200);
  assert.equal((await post({ moisture: 'wet' })).status, 400);
});
