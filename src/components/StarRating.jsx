// 5-star rating control. Click a star to set; click the same star again to clear.
export default function StarRating({ value = 0, onChange, readOnly = false }) {
  return (
    <div className={`stars ${readOnly ? 'stars--readonly' : ''}`} role="group" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star ${n <= value ? 'star--on' : ''}`}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          disabled={readOnly}
          onClick={() => onChange && onChange(n === value ? 0 : n)}
        >
          ★
        </button>
      ))}
    </div>
  )
}
