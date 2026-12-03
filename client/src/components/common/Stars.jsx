export default function Stars({ value = 0, max = 5 }) {
  const rounded = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={`${value.toFixed(1)} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < rounded ? 'star on' : 'star'}>{'\u2605'}</span>
      ))}
    </span>
  );
}