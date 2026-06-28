# 🎬 ScreenList

A simple, fast TV-show tracker: log the shows you've **watched**, build a **want-to-watch** list, rate everything out of five stars, and get **recommendations** — all without any login or backend.

I built this as a personal project for my mom, who wanted one place to keep track of what she's seen and what's next.

## What it does

- **Search any show** and add it with one tap. Every entry maps to real metadata and a poster from [TMDB](https://www.themoviedb.org/), so the lists always look right.
- **Three lists:** Watched, Want to Watch, and Recommended.
- **5-star ratings** on watched shows.
- **Recommendations with no AI/ML cost.** It pools TMDB's own "if you liked this, you'll like that" graph across the shows you rated 4★+, drops anything you've already added, and ranks what's left. Free and instant.
- **On-device storage.** Everything lives in your browser's `localStorage` — no account, no database. An Export/Import button lets you back up or move your lists between devices.

## How it works

- **React + Vite** single-page app.
- A small **serverless proxy** (`api/tmdb.js`) calls TMDB so the API key stays server-side and never ships to the browser. The same handler is mounted as Vite dev middleware, so `npm run dev` is fully functional on its own.
- The recommendation logic lives in [`src/lib/recommend.js`](src/lib/recommend.js).

## Running it locally

```bash
npm install
cp .env.example .env   # then paste your free TMDB v3 API key
npm run dev
```

Get a free key at <https://www.themoviedb.org/settings/api> (Developer / non-commercial).

## Deploying

Deploys to Vercel as-is. Set one environment variable in the Vercel project:

```
TMDB_API_KEY=<your TMDB v3 key>
```

---

Metadata and recommendations provided by [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
