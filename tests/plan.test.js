import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFallbackPlan, fetchPlan } from '../src/plan.js';

test('fallback has all sections with impact', () => {
  const p = buildFallbackPlan(320, { family: ['children'], commute: 'car' });
  for (const k of ['routine', 'indoorHacks', 'alternatives']) {
    assert.ok(p[k].length > 0);
    assert.ok(p[k].every((i) => i.impact.startsWith('Estimate:')));
  }
});
test('API failure falls back to rules', async () => {
  const failing = async () => { throw new Error('network'); };
  const p = await fetchPlan({ aqi: 200, family: [], commute: 'walk' }, failing);
  assert.equal(p.source, 'rules');
});
test('uses Gemini plan when API ok', async () => {
  const ok = async () => ({ ok: true, json: async () => ({ routine: [], indoorHacks: [], alternatives: [] }) });
  assert.equal((await fetchPlan({ aqi: 50 }, ok)).source, 'gemini');
});
