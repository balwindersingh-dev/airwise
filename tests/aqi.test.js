import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAqiCategory, validateCity } from '../src/aqi.js';

test('AQI categories', () => {
  assert.equal(getAqiCategory(30).label, 'Good');
  assert.equal(getAqiCategory(320).label, 'Hazardous');
  assert.equal(getAqiCategory(160).label, 'Unhealthy');
});
test('rejects invalid AQI', () => {
  assert.throws(() => getAqiCategory(-1), RangeError);
  assert.throws(() => getAqiCategory(NaN), RangeError);
});
test('city validation', () => {
  assert.equal(validateCity('Ludhiana').ok, true);
  assert.equal(validateCity('<script>').ok, false);
  assert.equal(validateCity('a').ok, false);
});
