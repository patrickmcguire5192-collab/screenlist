import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In production on Vercel, /api/tmdb is served by api/tmdb.js as a serverless
// function. During local `vite dev` there is no functions runtime, so we mount
// the SAME handler as dev middleware — that way `npm run dev` alone is fully
// working (search + recommendations) with no separate process.
function devTmdbApi(mode) {
  return {
    name: 'dev-tmdb-api',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '')
      process.env.TMDB_API_KEY = env.TMDB_API_KEY
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/tmdb')) return next()
        // Shim the Vercel-style response helpers onto the raw Node response.
        res.status = (c) => { res.statusCode = c; return res }
        res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)) }
        res.send = (b) => res.end(b)
        const handler = (await import('./api/tmdb.js')).default
        try {
          await handler(req, res)
        } catch (err) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: String(err) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), devTmdbApi(mode)],
}))
