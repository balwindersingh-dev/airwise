import { fetchAqi, getAqiCategory, validateCity } from './aqi.js';
import { fetchPlan } from './plan.js';
import { T } from './i18n.js';

const $ = (id) => document.getElementById(id);
let lang = 'en';

function applyLang() {
  const t = T[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t[el.dataset.t]));
}

function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

function renderList(title, items) {
  return `<section class="card"><h3>${esc(title)}</h3><ul>${items.map((i) => `<li>${esc(i.text)}<small>${esc(i.impact)}</small></li>`).join('')}</ul></section>`;
}

function renderResult(place, aqi, plan) {
  const { label, color } = getAqiCategory(aqi);
  const t = T[lang];
  $('result').innerHTML = `<div class="gauge" style="--c:${color}"><b>${aqi}</b><span>${esc(label)}<br>${esc(place)}</span></div>
    ${renderList(t.routine, plan.routine)}${renderList(t.indoor, plan.indoorHacks)}${renderList(t.alt, plan.alternatives)}
    <p class="note">${t.note} ${plan.source === 'rules' ? '(offline tips, English only)' : ''}</p>`;
}

async function run(manualAqi) {
  const status = $('status'), t = T[lang];
  status.textContent = '';
  const v = validateCity($('city').value);
  if (!v.ok) { status.textContent = v.error; $('city').focus(); return; }
  $('result').innerHTML = `<p>${t.loading}</p>`;
  let reading;
  try {
    reading = manualAqi != null ? { place: v.city, aqi: manualAqi } : await fetchAqi(v.city);
  } catch (e) {
    $('result').innerHTML = '';
    status.textContent = `${e.message} ${t.manual}`;
    $('manual').hidden = false; $('manualAqi').focus();
    return;
  }
  $('manual').hidden = true;
  const family = [...document.querySelectorAll('input[name=family]:checked')].map((c) => c.value);
  const plan = await fetchPlan({ city: v.city, aqi: reading.aqi, pm25: reading.pm25, family, commute: $('commute').value, home: $('home').value, lang });
  renderResult(reading.place, reading.aqi, plan);
}

$('form').addEventListener('submit', (e) => { e.preventDefault(); run(); });
$('manualGo').addEventListener('click', () => { const n = Number($('manualAqi').value); if (Number.isFinite(n) && n >= 0 && n <= 500) run(n); else $('status').textContent = 'AQI must be 0-500.'; });
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  document.querySelectorAll('[data-lang]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  applyLang();
}));
applyLang();
