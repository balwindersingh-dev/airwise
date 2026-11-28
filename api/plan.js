// Vercel serverless function. The Gemini key stays on the server (GEMINI_API_KEY).
const LANGS = { en: 'English', hi: 'Hindi', pa: 'Punjabi (Gurmukhi)' };
const clean = (s, n = 60) => String(s ?? '').replace(/[^\p{L}\s.,'-]/gu, '').slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server is missing GEMINI_API_KEY' });
  const b = req.body || {};
  const aqi = Number(b.aqi);
  if (!Number.isFinite(aqi) || aqi < 0 || aqi > 1000) return res.status(400).json({ error: 'Invalid aqi' });
  const family = (Array.isArray(b.family) ? b.family : []).map((f) => clean(f, 20)).slice(0, 5);
  const prompt = `You are AirWise, an air-quality assistant for families. Live data: city ${clean(b.city)}, US AQI ${aqi}, PM2.5 ${Number(b.pm25) || 'unknown'}.
Household: ${family.join(', ') || 'no sensitive members'}; commute: ${clean(b.commute, 15)}; home: ${clean(b.home, 20)}.
Reply in ${LANGS[b.lang] || 'English'} with JSON only: {"routine":[{"text":"","impact":""}],"indoorHacks":[...],"alternatives":[...]}.
Give 3 items per list. Each "impact" explains the direct effect of the choice and must start with "Estimate:". No medical claims.`;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
    });
    if (!r.ok) {
      const body = await r.text();
      throw new Error(`Gemini ${r.status}: ${body.slice(0, 300)}`);
    }
    const data = await r.json();
    const plan = JSON.parse(data.candidates[0].content.parts[0].text);
    if (!['routine', 'indoorHacks', 'alternatives'].every((k) => Array.isArray(plan[k]))) throw new Error('Bad shape');
    return res.status(200).json(plan);
  } catch (e) { console.error('plan error:', e.message);
    return res.status(502).json({ error: 'Plan generation failed' });
  }
}
