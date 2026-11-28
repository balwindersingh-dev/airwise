// Vercel serverless function. The Gemini key stays on the server (GEMINI_API_KEY).
export const config = { maxDuration: 30 };

const LANGS = { en: 'English', hi: 'Hindi', pa: 'Punjabi (Gurmukhi)' };
const MODELS = ['gemini-3.8-flash', 'gemini-flash-latest'];
const RETRYABLE = [429, 500, 503];
const clean = (s, n = 60) => String(s ?? '').replace(/[^\p{L}\s.,'-]/gu, '').slice(0, n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callGemini(model, key, prompt) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) {
    const body = await r.text();
    const err = new Error(`Gemini ${r.status} (${model}): ${body.slice(0, 200)}`);
    err.status = r.status;
    throw err;
  }
  const data = await r.json();
  const plan = JSON.parse(data.candidates[0].content.parts[0].text);
  if (!['routine', 'indoorHacks', 'alternatives'].every((k) => Array.isArray(plan[k]))) throw new Error('Bad shape');
  return plan;
}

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

  // Try each model; retry once on temporary errors (overloaded / rate limited).
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return res.status(200).json(await callGemini(model, key, prompt));
      } catch (e) {
        console.error('plan error:', e.message);
        if (!RETRYABLE.includes(e.status)) break;
        await sleep(800);
      }
    }
  }
  return res.status(502).json({ error: 'Plan generation failed' });
}
