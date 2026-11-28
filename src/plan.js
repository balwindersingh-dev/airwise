// Plan generation: Gemini via /api/plan, with a rule-based fallback if the call fails.
const item = (text, impact) => ({ text, impact });

export function buildFallbackPlan(aqi, { family = [], commute = 'walk' } = {}) {
  const high = aqi > 150, mid = aqi > 100, sensitive = family.length > 0;
  const routine = high
    ? [item('Keep outdoor time to essential trips; go after midday when air is usually cleaner.', 'Estimate: fewer hours outside cuts the dose of fine particles you breathe.'),
       item('Wear a fitted N95/FFP2 mask outdoors.', 'Estimate: a well-fitted N95 filters most fine particles.')]
    : [item(mid ? 'Do exercise indoors or in the afternoon.' : 'Outdoor activity is fine; avoid peak traffic hours.', 'Estimate: less traffic-hour exposure lowers your daily dose.')];
  if (sensitive) routine.push(item('Children, elders and people with asthma should limit outdoor play today.', 'Estimate: sensitive groups feel effects at lower AQI.'));
  const indoorHacks = [
    item('Ventilate briefly when AQI is lowest; keep windows shut during peaks.', 'Estimate: stops outdoor smog from flowing in.'),
    item('Wet-mop instead of sweeping; run a HEPA purifier in the bedroom.', 'Estimate: keeps settled dust from going airborne.'),
    item('Use the kitchen exhaust fan while cooking.', 'Estimate: cooking smoke is a major indoor PM2.5 source.'),
  ];
  const alternatives = [
    commute === 'car' ? item('Carpool or switch to metro/bus for some trips.', 'Estimate: one fewer car trip avoids roughly 2 kg CO2 per 10 km.') : item('Keep using public transport or walking for short trips.', 'Estimate: zero tailpipe emissions on your trip.'),
    item('Never burn leaves or waste; report open burning.', 'Estimate: open burning adds heavily to local PM2.5.'),
  ];
  return { routine, indoorHacks, alternatives, source: 'rules' };
}

export async function fetchPlan(payload, fetchImpl = fetch) {
  try {
    const r = await fetchImpl('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) throw new Error(`status ${r.status}`);
    return { ...(await r.json()), source: 'gemini' };
  } catch {
    return buildFallbackPlan(payload.aqi, payload);
  }
}
