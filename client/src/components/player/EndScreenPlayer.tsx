import type { StandingEntry } from '@fruitpicker/shared';
import { fruitBreakdown } from '../../lib/fruitBreakdown';

interface EndScreenPlayerProps {
  standings: StandingEntry[] | null;
  winnerPlayerIds: string[] | null;
  playerId: string;
}

export function EndScreenPlayer({ standings, winnerPlayerIds, playerId }: EndScreenPlayerProps) {
  const me = standings?.find((s) => s.playerId === playerId);
  const iWon = winnerPlayerIds?.includes(playerId) ?? false;
  const breakdown = me ? fruitBreakdown(me.fruitCounts) : '';

  return (
    <div className="end-screen">
      <h1>{iWon ? 'You won! 🏆' : "Time's up!"}</h1>
      {me && (
        <p className="end-screen-me">
          You finished #{me.rank} with {me.score} points{breakdown ? ` (${breakdown})` : ''}
        </p>
      )}
    </div>
  );
}
