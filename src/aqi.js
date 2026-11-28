// AQI helpers: categories, input validation, live data from Open-Meteo (no API key needed).
export const AQI_LEVELS = [
  [50, 'Good', '#1b6e3a'], [100, 'Moderate', '#8a5a00'],
  [150, 'Unhealthy for sensitive groups', '#a33a00'], [200, 'Unhealthy', '#b3261e'],
  [300, 'Very unhealthy', '#7a1fa2'], [Infinity, 'Hazardous', '#5c1212'],
];

export function getAqiCategory(aqi) {
  if (typeof aqi !== 'number' || !Number.isFinite(aqi) || aqi < 0) throw new RangeError('AQI must be a non-negative number');
  const [, label, color] = AQI_LEVELS.find(([max]) => aqi <= max);
  return { label, color };
}

// Letters, spaces and . , ' - only: keeps odd characters out of API calls and prompts.
export function validateCity(city) {
  const c = String(city ?? '').trim();
  return /^[\p{L}\s.,'-]{2,60}$/u.test(c) ? { ok: true, city: c } : { ok: false, error: 'Enter a city name (2-60 letters).' };
}

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Air quality service unavailable');
  return r.json();
}

export async function fetchAqi(city) {
  const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
  const p = g.results?.[0];
  if (!p) throw new Error('City not found. Check the spelling.');
  const a = await getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.latitude}&longitude=${p.longitude}&current=us_aqi,pm2_5`);
  const { us_aqi: aqi, pm2_5: pm25 } = a.current ?? {};
  if (typeof aqi !== 'number') throw new Error('No live reading for this place.');
  return { place: [p.name, p.admin1].filter(Boolean).join(', '), aqi: Math.round(aqi), pm25 };
}
