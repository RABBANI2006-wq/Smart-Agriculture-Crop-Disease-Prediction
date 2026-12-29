import test from 'node:test'; import assert from 'node:assert'; import { fieldColor } from './color.js';
test('field colour follows soil moisture', () => { assert.equal(fieldColor(20), '#b5793a'); assert.equal(fieldColor(70), '#2f8f46'); });
