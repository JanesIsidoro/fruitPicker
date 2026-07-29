import type { PlayerView } from '@fruitpicker/shared';
import { fruitBreakdown } from '../../lib/fruitBreakdown';

interface LeaderboardProps {
  players: PlayerView[];
  highlightPlayerId?: string;
}

export function Leaderboard({ players, highlightPlayerId }: LeaderboardProps) {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));

  return (
    <ol className="leaderboard">
      {sorted.map((player) => {
        const breakdown = fruitBreakdown(player.fruitCounts);
        return (
          <li
            key={player.id}
            className={
              'leaderboard-row' +
              (player.id === highlightPlayerId ? ' leaderboard-row--me' : '') +
              (!player.connected ? ' leaderboard-row--disconnected' : '')
            }
          >
            <div className="leaderboard-row-main">
              <span className="leaderboard-nickname">{player.nickname}</span>
              <span className="leaderboard-score">{player.score}</span>
            </div>
            {breakdown && <span className="leaderboard-breakdown">{breakdown}</span>}
          </li>
        );
      })}
      {sorted.length === 0 && <li className="leaderboard-empty">No players yet</li>}
    </ol>
  );
}
