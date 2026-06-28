import { getRecommendations, toStoredShow } from './tmdb'

// Build a recommendation list with zero ML, using TMDB's own recommendation
// graph. Strategy:
//   1. Take the user's WATCHED shows that she rated >= 4 stars (her favorites).
//   2. Ask TMDB for recommendations off each of those.
//   3. Pool the results, weighting each by the source show's star rating.
//   4. Drop anything she's already added (watched or watchlist).
//   5. Rank by accumulated score (a show recommended by several favorites,
//      and by higher-rated favorites, floats to the top).
export async function buildRecommendations(watched, watchlist) {
  const favorites = watched.filter((s) => (s.rating || 0) >= 4)
  if (favorites.length === 0) return []

  const known = new Set([...watched, ...watchlist].map((s) => s.id))
  const scores = new Map() // id -> { show, score, becauseOf: Set<name> }

  const lists = await Promise.all(
    favorites.map((fav) =>
      getRecommendations(fav.id)
        .then((recs) => ({ fav, recs }))
        .catch(() => ({ fav, recs: [] })),
    ),
  )

  for (const { fav, recs } of lists) {
    const weight = fav.rating || 4
    for (const raw of recs) {
      if (known.has(raw.id)) continue
      const existing = scores.get(raw.id)
      if (existing) {
        existing.score += weight
        existing.becauseOf.add(fav.name)
      } else {
        scores.set(raw.id, {
          show: toStoredShow(raw),
          score: weight,
          becauseOf: new Set([fav.name]),
        })
      }
    }
  }

  return [...scores.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 24)
    .map(({ show, becauseOf }) => ({ ...show, becauseOf: [...becauseOf] }))
}
