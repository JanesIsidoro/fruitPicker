import type { StandingEntry } from '@fruitpicker/shared';
import { fruitBreakdown } from '../../lib/fruitBreakdown';

interface EndScreenHostProps {
  standings: StandingEntry[] | null;
  winnerPlayerIds: string[] | null;
}

export function EndScreenHost({ standings, winnerPlayerIds }: EndScreenHostProps) {
  const winners = standings?.filter((s) => winnerPlayerIds?.includes(s.playerId)) ?? [];

  return (
    <div className="end-screen">
      <h1>Time's up!</h1>
      {winners.length > 1 ? (
        <p className="end-screen-winner">It's a tie! {winners.map((w) => w.nickname).join(' & ')}</p>
      ) : winners.length === 1 ? (
        <p className="end-screen-winner">🏆 {winners[0].nickname} wins!</p>
      ) : (
        <p className="end-screen-winner">No winner — nobody scored.</p>
      )}
      <ol className="end-screen-standings">
        {standings?.map((entry) => {
          const breakdown = fruitBreakdown(entry.fruitCounts);
          return (
            <li key={entry.playerId}>
              <div className="end-screen-standings-main">
                <span>
                  #{entry.rank} {entry.nickname}
                </span>
                <span>{entry.score}</span>
              </div>
              {breakdown && <span className="end-screen-standings-breakdown">{breakdown}</span>}
            </li>
          );
        })}
      </ol>
      <a className="end-screen-restart" href="/">
        Start a new game
      </a>
    </div>
  );
}
