import { FRUIT_POINTS, type ActiveFruitView } from '@fruitpicker/shared';

interface BoardGridProps {
  rows: number;
  cols: number;
  activeFruits: ActiveFruitView[];
  onCellClick?: (row: number, col: number) => void;
}

export function BoardGrid({ rows, cols, activeFruits, onCellClick }: BoardGridProps) {
  const interactive = Boolean(onCellClick);
  const fruitByCell = new Map(activeFruits.map((f) => [`${f.row},${f.col}`, f]));

  const cells = Array.from({ length: rows * cols }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const fruit = fruitByCell.get(`${row},${col}`);
    return (
      <div
        key={i}
        role={interactive ? 'button' : undefined}
        className={
          'board-cell' + (fruit ? ' board-cell--fruit' : '') + (interactive ? ' board-cell--interactive' : '')
        }
        onClick={interactive ? () => onCellClick!(row, col) : undefined}
      >
        {fruit && (
          <span className="board-cell-fruit">
            <span className="board-cell-emoji">{fruit.emoji}</span>
            <span className="board-cell-points">{FRUIT_POINTS[fruit.emoji]}</span>
          </span>
        )}
      </div>
    );
  });

  return (
    <div className="board-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {cells}
    </div>
  );
}
