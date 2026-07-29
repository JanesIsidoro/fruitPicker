import { FRUIT_TYPES } from '@fruitpicker/shared';

export function FruitLegend() {
  return (
    <ul className="fruit-legend">
      {FRUIT_TYPES.map((f) => (
        <li key={f.emoji} className="fruit-legend-item">
          <span className="fruit-legend-emoji">{f.emoji}</span>
          <span className="fruit-legend-points">{f.points}</span>
        </li>
      ))}
    </ul>
  );
}
