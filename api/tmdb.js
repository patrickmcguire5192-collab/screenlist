// Serverless proxy for the TMDB API.
//
// Why a proxy: it keeps TMDB_API_KEY server-side so the key never ships to the
// browser. The client calls /api/tmdb/<tmdb-path>?<query>; vercel.json does NOT
// need a rewrite for this because the request path already starts with /api/.
//
// IMPORTANT (lesson carried over from the phanduel-app project): do NOT rename
// this to a `[...path].js` catch-all. That is a Next.js feature; on a plain Vite
// project it silently 404s on multi-segment paths. We read the upstream path
// from the URL after "/api/tmdb/" instead.

const TMDB_BASE = 'https://api.themoviedb.org/3'

export default async function handler(req, res) {
  const apiKey = process.env.TMDB_API_KEY
  if (!apiKey) {
    res.status(500).json({ error: 'TMDB_API_KEY is not configured on the server.' })
    return
  }

  // Everything after "/api/tmdb/" is the TMDB endpoint path.
  const url = new URL(req.url, 'http://localhost')
  const path = url.pathname.replace(/^\/api\/tmdb\/?/, '')
  if (!path) {
    res.status(400).json({ error: 'Missing TMDB path.' })
    return
  }

  // Forward all incoming query params, then inject the API key.
  const params = new URLSearchParams(url.search)
  params.set('api_key', apiKey)

  const upstream = `${TMDB_BASE}/${path}?${params.toString()}`

  try {
    const r = await fetch(upstream)
    const body = await r.text()
    res.setHeader('Content-Type', 'application/json')
    // Cache successful responses at the edge for a day — TMDB metadata is stable.
    if (r.ok) res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate')
    res.status(r.status).send(body)
  } catch (err) {
    res.status(502).json({ error: 'Failed to reach TMDB.', detail: String(err) })
  }
}
