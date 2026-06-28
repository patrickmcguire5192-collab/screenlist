import { useState } from 'react'
import { getWatchProviders, posterUrl } from '../lib/tmdb'

// Which country's streaming options to show. (Mom is in the US; change here if
// that ever needs to vary.)
const REGION = 'US'

// Ordered so subscription services come first, then rentals, then buy.
const GROUPS = [
  { key: 'flatrate', label: 'Stream' },
  { key: 'rent', label: 'Rent' },
  { key: 'buy', label: 'Buy' },
]

// Lazy "Where to watch" expander. Fetches only when first opened, so a grid of
// cards doesn't fire dozens of provider lookups on load.
export default function WatchProviders({ showId }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(null) // null = not yet fetched
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && data === null && !loading) {
      setLoading(true)
      try {
        setData(await getWatchProviders(showId, REGION))
      } catch {
        setError('Could not load streaming info.')
      } finally {
        setLoading(false)
      }
    }
  }

  const hasAny = data && GROUPS.some((g) => data[g.key]?.length)

  return (
    <div className="watch">
      <button className="watch__toggle" onClick={toggle} aria-expanded={open}>
        {open ? '▾' : '▸'} Where to watch
      </button>
      {open && (
        <div className="watch__panel">
          {loading && <p className="watch__hint">Checking…</p>}
          {error && <p className="watch__hint watch__hint--err">{error}</p>}
          {!loading && !error && !hasAny && (
            <p className="watch__hint">No US streaming options listed.</p>
          )}
          {!loading &&
            hasAny &&
            GROUPS.map((g) =>
              data[g.key]?.length ? (
                <div key={g.key} className="watch__group">
                  <span className="watch__label">{g.label}</span>
                  <div className="watch__logos">
                    {data[g.key].map((p) => (
                      <img
                        key={p.provider_id}
                        className="watch__logo"
                        src={posterUrl(p.logo_path, 'w45')}
                        alt={p.provider_name}
                        title={`${g.label}: ${p.provider_name}`}
                        loading="lazy"
                      />
                    ))}
                  </div>
                </div>
              ) : null,
            )}
          {hasAny && data.link && (
            <a className="watch__credit" href={data.link} target="_blank" rel="noreferrer">
              Source: JustWatch ↗
            </a>
          )}
        </div>
      )}
    </div>
  )
}
