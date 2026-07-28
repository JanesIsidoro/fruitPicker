import type { PlayerView } from '@fruitpicker/shared';

interface LeaderboardProps {
  players: PlayerView[];
  highlightPlayerId?: string;
}

export function Leaderboard({ players, highlightPlayerId }: LeaderboardProps) {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));

  return (
    <ol className="leaderboard">
      {sorted.map((player) => (
        <li
          key={player.id}
          className={
            'leaderboard-row' +
            (player.id === highlightPlayerId ? ' leaderboard-row--me' : '') +
            (!player.connected ? ' leaderboard-row--disconnected' : '')
          }
        >
          <span className="leaderboard-nickname">{player.nickname}</span>
          <span className="leaderboard-score">{player.score}</span>
        </li>
      ))}
      {sorted.length === 0 && <li className="leaderboard-empty">No players yet</li>}
    </ol>
  );
}
