import { useMemo, useState } from 'react'
import SearchBar from './components/SearchBar'
import ShowCard from './components/ShowCard'
import { useLocalStorage } from './lib/useLocalStorage'
import { toStoredShow } from './lib/tmdb'
import { buildRecommendations } from './lib/recommend'

const TABS = [
  { key: 'watched', label: 'Watched' },
  { key: 'watchlist', label: 'Want to Watch' },
  { key: 'recommended', label: 'Recommended' },
]

export default function App() {
  const [watched, setWatched] = useLocalStorage('screenlist.watched', [])
  const [watchlist, setWatchlist] = useLocalStorage('screenlist.watchlist', [])
  const [tab, setTab] = useState('watched')

  const [recs, setRecs] = useState([])
  const [recsLoading, setRecsLoading] = useState(false)
  const [recsError, setRecsError] = useState('')

  const knownIds = useMemo(
    () => new Set([...watched, ...watchlist].map((s) => s.id)),
    [watched, watchlist],
  )

  // --- list mutations -------------------------------------------------------
  function addToWatchlist(raw) {
    const show = toStoredShow(raw)
    if (knownIds.has(show.id)) return
    setWatchlist((prev) => [show, ...prev])
  }

  function addToWatched(raw) {
    const show = { ...toStoredShow(raw), rating: 0 }
    if (knownIds.has(show.id)) return
    setWatched((prev) => [show, ...prev])
  }

  function rate(id, rating) {
    setWatched((prev) => prev.map((s) => (s.id === id ? { ...s, rating } : s)))
  }

  function remove(id, from) {
    const setter = from === 'watched' ? setWatched : setWatchlist
    setter((prev) => prev.filter((s) => s.id !== id))
  }

  function moveToWatched(show) {
    setWatchlist((prev) => prev.filter((s) => s.id !== show.id))
    setWatched((prev) => [{ ...show, rating: 0 }, ...prev])
  }

  function addRecToWatchlist(rec) {
    const { becauseOf, ...show } = rec
    if (knownIds.has(show.id)) return
    setWatchlist((prev) => [show, ...prev])
    setRecs((prev) => prev.filter((r) => r.id !== show.id))
  }

  // --- recommendations ------------------------------------------------------
  async function refreshRecs() {
    setRecsLoading(true)
    setRecsError('')
    try {
      const list = await buildRecommendations(watched, watchlist)
      setRecs(list)
    } catch {
      setRecsError('Could not load recommendations right now.')
    } finally {
      setRecsLoading(false)
    }
  }

  function onSelectTab(key) {
    setTab(key)
    if (key === 'recommended' && recs.length === 0 && !recsLoading) refreshRecs()
  }

  // --- backup ---------------------------------------------------------------
  function exportData() {
    const blob = new Blob([JSON.stringify({ watched, watchlist }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'screenlist-backup.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function importData(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (Array.isArray(data.watched)) setWatched(data.watched)
        if (Array.isArray(data.watchlist)) setWatchlist(data.watchlist)
      } catch {
        alert('That file does not look like a ScreenList backup.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const favoritesCount = watched.filter((s) => (s.rating || 0) >= 4).length

  return (
    <div className="app">
      <header className="header">
        <h1 className="header__title">🎬 ScreenList</h1>
        <div className="header__backup">
          <button className="btn btn--ghost" onClick={exportData}>Export</button>
          <label className="btn btn--ghost">
            Import
            <input type="file" accept="application/json" onChange={importData} hidden />
          </label>
        </div>
      </header>

      <SearchBar onPick={addToWatched} knownIds={knownIds} />
      <p className="search__note">
        Tip: searching adds to <strong>Watched</strong>. Use the buttons on a card to move it
        to your wishlist or rate it.
      </p>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`tab ${tab === t.key ? 'tab--active' : ''}`}
            onClick={() => onSelectTab(t.key)}
          >
            {t.label}
            {t.key === 'watched' && watched.length > 0 && <span className="tab__count">{watched.length}</span>}
            {t.key === 'watchlist' && watchlist.length > 0 && <span className="tab__count">{watchlist.length}</span>}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'watched' && (
          <Grid
            empty="No shows yet — search above to add the ones you've seen."
            items={watched}
            render={(s) => (
              <ShowCard
                key={s.id}
                show={s}
                rating={s.rating}
                onRate={(r) => rate(s.id, r)}
                actions={
                  <>
                    <button className="btn btn--small" onClick={() => { remove(s.id, 'watched'); setWatchlist((p) => [{ ...s }, ...p]) }}>→ Wishlist</button>
                    <button className="btn btn--small btn--danger" onClick={() => remove(s.id, 'watched')}>Remove</button>
                  </>
                }
              />
            )}
          />
        )}

        {tab === 'watchlist' && (
          <Grid
            empty="Your wishlist is empty. Add shows you want to watch."
            items={watchlist}
            render={(s) => (
              <ShowCard
                key={s.id}
                show={s}
                actions={
                  <>
                    <button className="btn btn--small btn--primary" onClick={() => moveToWatched(s)}>✓ Watched it</button>
                    <button className="btn btn--small btn--danger" onClick={() => remove(s.id, 'watchlist')}>Remove</button>
                  </>
                }
              />
            )}
          />
        )}

        {tab === 'recommended' && (
          <div>
            <div className="recs__bar">
              <button className="btn btn--primary" onClick={refreshRecs} disabled={recsLoading}>
                {recsLoading ? 'Finding shows…' : 'Refresh recommendations'}
              </button>
              <span className="recs__hint">
                Based on your {favoritesCount} show{favoritesCount === 1 ? '' : 's'} rated 4★ or higher.
              </span>
            </div>
            {recsError && <p className="search__error">{recsError}</p>}
            {!recsLoading && recs.length === 0 && favoritesCount === 0 && (
              <p className="empty">Rate a few watched shows 4★ or 5★, then come back here for picks.</p>
            )}
            <Grid
              empty=""
              items={recs}
              render={(s) => (
                <ShowCard
                  key={s.id}
                  show={s}
                  footnote={s.becauseOf ? `Because you liked ${s.becauseOf.slice(0, 2).join(', ')}` : null}
                  actions={
                    <button className="btn btn--small btn--primary" onClick={() => addRecToWatchlist(s)}>+ Want to watch</button>
                  }
                />
              )}
            />
          </div>
        )}
      </main>

      <footer className="footer">
        <p className="footer__sig">Created by Mac McGuire using Claude Code</p>
        <p className="footer__credit">
          Data and images provided by{' '}
          <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>
          {' '}· streaming info by{' '}
          <a href="https://www.justwatch.com/" target="_blank" rel="noreferrer">JustWatch</a>.
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </footer>
    </div>
  )
}

function Grid({ items, render, empty }) {
  if (items.length === 0) return empty ? <p className="empty">{empty}</p> : null
  return <div className="grid">{items.map(render)}</div>
}
