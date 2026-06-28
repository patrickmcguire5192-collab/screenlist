// Thin client for our serverless TMDB proxy. The browser never sees the API key.

const IMG_BASE = 'https://image.tmdb.org/t/p'

async function tmdb(path, params = {}) {
  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`/api/tmdb/${path}${qs ? `?${qs}` : ''}`)
  if (!res.ok) throw new Error(`TMDB request failed (${res.status})`)
  return res.json()
}

// Search TV shows by name. Returns the raw TMDB result objects.
export function searchTV(query) {
  return tmdb('search/tv', { query, include_adult: 'false' }).then((d) => d.results || [])
}

// Full details for one show (used to enrich a card if needed).
export function getShow(id) {
  return tmdb(`tv/${id}`)
}

// TMDB's precomputed "people who liked this also liked..." list.
export function getRecommendations(id) {
  return tmdb(`tv/${id}/recommendations`).then((d) => d.results || [])
}

// "Where to watch" — streaming/rental/buy options for one country (JustWatch
// data via TMDB). Returns the region object: { link, flatrate, rent, buy }.
export function getWatchProviders(id, region = 'US') {
  return tmdb(`tv/${id}/watch/providers`).then((d) => (d.results || {})[region] || {})
}

// Build a poster URL. size: w185 | w342 | w500 | original. Returns null if none.
export function posterUrl(posterPath, size = 'w342') {
  return posterPath ? `${IMG_BASE}/${size}${posterPath}` : null
}

// Reduce a raw TMDB show to the fields we store locally.
export function toStoredShow(raw) {
  return {
    id: raw.id,
    name: raw.name,
    poster_path: raw.poster_path || null,
    first_air_date: raw.first_air_date || '',
    overview: raw.overview || '',
    vote_average: raw.vote_average || 0,
  }
}
