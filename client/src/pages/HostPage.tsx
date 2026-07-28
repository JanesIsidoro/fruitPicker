import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { EVENTS } from '@fruitpicker/shared';
import { CountdownTimer } from '../components/host/CountdownTimer';
import { EndScreenHost } from '../components/host/EndScreenHost';
import { LobbyPlayerList } from '../components/host/LobbyPlayerList';
import { QrJoinPanel } from '../components/host/QrJoinPanel';
import { RoundEndScreen } from '../components/host/RoundEndScreen';
import { BoardGrid } from '../components/shared/BoardGrid';
import { Leaderboard } from '../components/shared/Leaderboard';
import { useGameSession } from '../hooks/useGameSession';
import { formatRoundDuration } from '../lib/formatRoundDuration';
import { socket, SERVER_URL } from '../socket';

export function HostPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const navState = location.state as { hostIp?: string } | null;
  const [hostIp, setHostIp] = useState<string | undefined>(navState?.hostIp);
  const session = useGameSession(sessionId);

  useEffect(() => {
    // Only needed for the dev LAN-IP join URL heuristic — production uses window.location.origin.
    if (!import.meta.env.DEV || hostIp) return;
    fetch(`${SERVER_URL}/health`)
      .then((r) => r.json())
      .then((data: { hostIp: string }) => setHostIp(data.hostIp))
      .catch(() => {});
  }, [hostIp]);

  if (!sessionId) return null;

  const handleStartGame = () => {
    socket.emit(EVENTS.HOST_START_GAME, { sessionId });
  };

  const handleNextRound = () => {
    socket.emit(EVENTS.HOST_NEXT_ROUND, { sessionId });
  };

  return (
    <div className="host-page">
      {session.status === 'lobby' && (
        <div className="host-lobby">
          <QrJoinPanel sessionId={sessionId} hostIp={hostIp} />
          <p className="host-lobby-settings">
            {session.totalRounds} round{session.totalRounds === 1 ? '' : 's'} ·{' '}
            {formatRoundDuration(session.roundDurationMs)} each
          </p>
          <LobbyPlayerList players={session.players} />
          <button
            className="host-lobby-start"
            onClick={handleStartGame}
            disabled={session.players.length === 0}
          >
            Start Game
          </button>
        </div>
      )}

      {session.status === 'playing' && (
        <div className="host-playing">
          <p className="host-round-label">
            Round {session.currentRound} of {session.totalRounds}
          </p>
          <CountdownTimer remainingMs={session.remainingMs} />
          <BoardGrid rows={session.boardRows} cols={session.boardCols} activeFruit={session.activeFruit} />
          <Leaderboard players={session.players} />
        </div>
      )}

      {session.status === 'roundEnd' && (
        <RoundEndScreen
          currentRound={session.currentRound}
          totalRounds={session.totalRounds}
          players={session.players}
          onNextRound={handleNextRound}
        />
      )}

      {session.status === 'ended' && (
        <EndScreenHost standings={session.standings} winnerPlayerIds={session.winnerPlayerIds} />
      )}

      {session.errorMessage && <div className="banner-error">{session.errorMessage}</div>}
    </div>
  );
}
