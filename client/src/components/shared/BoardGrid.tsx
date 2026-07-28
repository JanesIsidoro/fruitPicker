import type { ActiveFruitView } from '@fruitpicker/shared';

interface BoardGridProps {
  rows: number;
  cols: number;
  activeFruit: ActiveFruitView | null;
  onCellClick?: (row: number, col: number) => void;
}

export function BoardGrid({ rows, cols, activeFruit, onCellClick }: BoardGridProps) {
  const interactive = Boolean(onCellClick);

  const cells = Array.from({ length: rows * cols }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const hasFruit = activeFruit?.row === row && activeFruit?.col === col;
    return (
      <div
        key={i}
        role={interactive ? 'button' : undefined}
        className={
          'board-cell' +
          (hasFruit ? ' board-cell--fruit' : '') +
          (interactive ? ' board-cell--interactive' : '')
        }
        onClick={interactive ? () => onCellClick!(row, col) : undefined}
      >
        {hasFruit ? activeFruit!.emoji : ''}
      </div>
    );
  });

  return (
    <div className="board-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {cells}
    </div>
  );
}
