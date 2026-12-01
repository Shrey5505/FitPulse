# FitPulse

FitPulse is a responsive, local-first gym, workout, water, steps, and health tracking PWA.

## Run locally

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`.

Or deploy the repository root directly to GitHub Pages. The app uses plain HTML, CSS, and JavaScript with no build step or API keys.

## Features

- First-run profile setup with age, BMI, BMR, calorie and protein targets
- Local health sync simulation with manual and +500 step controls
- Persistent `localStorage` profile and workout history
- Gym, weight-loss, hypertrophy, home, and cardio programs
- Monday–Sunday workout selector with exercise detail guides
- Inline SVG multi-frame posture illustrations
- Set tracking, workout logging, personal records, rest timer, streaks, macros and water tracking
- Responsive dashboard with bottom navigation on mobile
- PWA manifest and offline service worker

## Structure

- `index.html` — application shell
- `styles.css` — responsive dark athletic interface
- `app.js` — state, UI, charts, timers and workout data
- `manifest.webmanifest` — PWA metadata
- `sw.js` — offline cache

All app data is stored in browser `localStorage`. Resetting app data is available in Profile Settings.
