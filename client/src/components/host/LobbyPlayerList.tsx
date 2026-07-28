import type { PlayerView } from '@fruitpicker/shared';

interface LobbyPlayerListProps {
  players: PlayerView[];
}

export function LobbyPlayerList({ players }: LobbyPlayerListProps) {
  return (
    <div className="lobby-players">
      <h2>Players ({players.length})</h2>
      <ul>
        {players.map((player) => (
          <li key={player.id}>{player.nickname}</li>
        ))}
        {players.length === 0 && <li className="lobby-players-empty">Waiting for players to join…</li>}
      </ul>
    </div>
  );
}
