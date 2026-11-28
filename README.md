# AirWise: Urban Air Quality Assistant

PromptWars Virtual, Challenge 6. A GenAI assistant that turns live air-quality data into a daily routine, indoor air hacks and sustainable alternatives for a family, each with an explained impact.

## Features
- Live US AQI and PM2.5 for any city (Open-Meteo, no key needed)
- Personalised plan from Google Gemini (`gemini-2.5-flash`) based on city, AQI, family members, commute and home type
- Every suggestion has an "Estimate:" impact line
- English, Hindi and Punjabi
- Fallbacks: manual AQI entry if live data fails; rule-based tips if Gemini fails
- Accessible: labelled fields, aria-live results, keyboard focus, light/dark contrast, responsive

## Architecture
`index.html` + `src/` (vanilla ES modules, no build step) call `/api/plan` (Vercel serverless function), which calls Gemini. The API key never reaches the browser. City input is validated client-side and sanitised server-side before it enters the prompt.

```
src/aqi.js   AQI categories, validation, Open-Meteo calls
src/plan.js  plan fetch + offline fallback
src/i18n.js  UI strings (EN/HI/PA)
src/app.js   UI
api/plan.js  Gemini call (server only)
tests/       node:test unit tests
```

## Run
```
cp .env.example .env     # add GEMINI_API_KEY from Google AI Studio
npm i -g vercel
vercel dev               # http://localhost:3000
npm test
```
Deploy: import the repo in Vercel and set `GEMINI_API_KEY` as an environment variable.

## Gen AI usage
Gemini generates the three-part plan and the impact explanations in the chosen language. Built with GitHub Copilot in VS Code.

Not medical advice.
