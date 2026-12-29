const test = require('node:test'), assert = require('node:assert'), mongoose = require('mongoose');
const { app } = require('../server/app'), ai = require('../server/ai');
test('AgriSense integration', async (t) => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/agri_test');
  const s = app.listen(0), base = `http://localhost:${s.address().port}/api`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  await t.test('field has four zones', async () => assert.equal((await (await fetch(base + '/field')).json()).zones.length, 4));
  await t.test('JS model matches PyTorch', () => ai.predictLeaf(ai.M.parity.pixels).probs.forEach((p, i) => assert.ok(Math.abs(p - ai.M.parity.probs[i]) < 0.02)));
  await t.test('predict and save', async () => { assert.equal((await post('/predict', { pixels: ai.M.parity.pixels })).status, 200); });
  await t.test('bad image rejected', async () => assert.equal((await post('/predict', { pixels: [1] })).status, 400));
  await t.test('irrigation lowers need', async () => { const z = await (await post('/water/North', {})).json(); assert.ok(z[0].need < 0.5); });
  await t.test('regex chatbot', async () => assert.match((await (await post('/chat', { message: 'late blight?' })).json()).reply, /isolate/));
  await t.test('chat can irrigate a zone', async () => { const r = await (await post('/chat', { message: 'irrigate East' })).json(); assert.equal(r.watered, 'East'); });
  await t.test('history for the charts', async () => assert.equal((await (await fetch(base + '/history')).json()).North.length, 60));
  await mongoose.connection.db.dropDatabase(); await mongoose.disconnect(); s.close();
});
