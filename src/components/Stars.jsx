export default function Stars({ value = 0, onChange, label = "Rating" }) {
  const interactive = typeof onChange === "function";
  return (
    <span className={`stars${interactive ? "" : " static"}`} role={interactive ? "radiogroup" : "img"} aria-label={interactive ? label : `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) =>
        interactive ? (
          <button
            key={n}
            type="button"
            className={`star${n <= value ? " on" : ""}`}
            role="radio"
            aria-checked={n === value}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)}
          >
            ★
          </button>
        ) : (
          <span key={n} className={`star${n <= value ? " on" : ""}`} aria-hidden="true">★</span>
        )
      )}
    </span>
  );
}
