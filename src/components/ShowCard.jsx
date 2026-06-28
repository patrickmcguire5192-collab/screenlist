import { posterUrl } from '../lib/tmdb'
import StarRating from './StarRating'
import WatchProviders from './WatchProviders'

// One show in a grid. `actions` is rendered in the footer (buttons differ per tab).
export default function ShowCard({ show, rating, onRate, actions, footnote }) {
  const poster = posterUrl(show.poster_path)
  const year = (show.first_air_date || '').slice(0, 4)

  return (
    <div className="card">
      <div className="card__poster">
        {poster ? (
          <img src={poster} alt={`${show.name} poster`} loading="lazy" />
        ) : (
          <div className="card__poster--empty">No image</div>
        )}
      </div>
      <div className="card__body">
        <h3 className="card__title">{show.name}</h3>
        {year && <p className="card__year">{year}</p>}
        {footnote && <p className="card__footnote">{footnote}</p>}
        {onRate && <StarRating value={rating || 0} onChange={onRate} />}
        {actions && <div className="card__actions">{actions}</div>}
        <WatchProviders showId={show.id} />
      </div>
    </div>
  )
}
