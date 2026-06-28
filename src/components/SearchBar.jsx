import { useEffect, useRef, useState } from 'react'
import { searchTV, posterUrl } from '../lib/tmdb'

// Live search box. Debounces input, shows real TMDB results with posters, and
// calls onPick(rawShow) when the user chooses one — guaranteeing every added
// show maps to real metadata + an image.
export default function SearchBar({ onPick, knownIds }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const timer = useRef(null)

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    if (query.trim().length < 2) {
      setResults([])
      setError('')
      return
    }
    setLoading(true)
    timer.current = setTimeout(async () => {
      try {
        const r = await searchTV(query.trim())
        setResults(r.slice(0, 8))
        setError('')
      } catch {
        setError('Search failed — check your connection or API key.')
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 350)
    return () => timer.current && clearTimeout(timer.current)
  }, [query])

  function pick(show) {
    onPick(show)
    setQuery('')
    setResults([])
  }

  return (
    <div className="search">
      <input
        className="search__input"
        type="text"
        value={query}
        placeholder="Search for a show to add…"
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search for a show"
      />
      {loading && <p className="search__hint">Searching…</p>}
      {error && <p className="search__error">{error}</p>}
      {results.length > 0 && (
        <ul className="search__results">
          {results.map((show) => {
            const poster = posterUrl(show.poster_path, 'w185')
            const year = (show.first_air_date || '').slice(0, 4)
            const already = knownIds.has(show.id)
            return (
              <li key={show.id}>
                <button className="search__result" onClick={() => pick(show)} disabled={already}>
                  {poster ? (
                    <img src={poster} alt="" className="search__thumb" />
                  ) : (
                    <span className="search__thumb search__thumb--empty" />
                  )}
                  <span className="search__meta">
                    <span className="search__name">{show.name}</span>
                    <span className="search__sub">
                      {year || '—'}
                      {already ? ' · already added' : ''}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
