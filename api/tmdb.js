// Serverless proxy for the TMDB API.
//
// Why a proxy: it keeps TMDB_API_KEY server-side so the key never ships to the
// browser. The client calls /api/tmdb/<tmdb-path>?<query>.
//
// IMPORTANT (lesson carried over from the phanduel-app project): a flat function
// at api/tmdb.js only answers `/api/tmdb` exactly. Multi-segment paths like
// `/api/tmdb/search/tv` 404 at Vercel BEFORE reaching this function unless
// vercel.json rewrites `/api/tmdb/(.*)` -> `/api/tmdb?path=$1`. That rewrite
// hands us the real path in `req.query.path`. Do NOT use a `[...path].js`
// catch-all — that is a Next.js feature and silently 404s here too.

const TMDB_BASE = 'https://api.themoviedb.org/3'

export default async function handler(req, res) {
  const apiKey = process.env.TMDB_API_KEY
  if (!apiKey) {
    res.status(500).json({ error: 'TMDB_API_KEY is not configured on the server.' })
    return
  }

  const url = new URL(req.url, 'http://localhost')

  // In production the vercel.json rewrite passes the TMDB path as ?path=...
  // In local `vite dev` there is no rewrite, so fall back to the raw pathname.
  let path = url.searchParams.get('path')
  if (!path) path = url.pathname.replace(/^\/api\/tmdb\/?/, '')
  if (!path) {
    res.status(400).json({ error: 'Missing TMDB path.' })
    return
  }

  // Forward all incoming query params (minus our routing `path`), add the key.
  const params = new URLSearchParams(url.search)
  params.delete('path')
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
