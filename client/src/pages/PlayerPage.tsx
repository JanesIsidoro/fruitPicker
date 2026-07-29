import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EVENTS } from '@fruitpicker/shared';
import { EndScreenPlayer } from '../components/player/EndScreenPlayer';
import { OwnScoreBadge } from '../components/player/OwnScoreBadge';
import { BoardGrid } from '../components/shared/BoardGrid';
import { FruitLegend } from '../components/shared/FruitLegend';
import { Leaderboard } from '../components/shared/Leaderboard';
import { useGameSession } from '../hooks/useGameSession';
import { socket } from '../socket';

export function PlayerPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [playerId] = useState<string | null>(() =>
    sessionId ? localStorage.getItem(`fruitpicker:${sessionId}:playerId`) : null,
  );
  const session = useGameSession(sessionId);

  useEffect(() => {
    if (!sessionId) return;
    if (!playerId) navigate(`/join/${sessionId}`, { replace: true });
  }, [sessionId, playerId, navigate]);

  if (!sessionId || !playerId) return null;

  const me = session.players.find((p) => p.id === playerId);

  const handleCellClick = (row: number, col: number) => {
    const fruit = session.activeFruits.find((f) => f.row === row && f.col === col);
    if (!fruit) return;
    socket.emit(
      EVENTS.PLAYER_PICK,
      { sessionId, playerId, fruitId: fruit.fruitId, clientSentAt: Date.now() },
      () => {},
    );
  };

  const feedback = session.lastClaim
    ? session.lastClaim.winnerPlayerId === playerId
      ? 'You got it! 🎉'
      : `${session.lastClaim.winnerNickname} got it!`
    : null;

  return (
    <div className="player-page">
      {session.status === 'lobby' && <p className="player-waiting">Waiting for the host to start the game…</p>}

      {session.status === 'playing' && (
        <>
          <p className="player-round-label">
            Round {session.currentRound} of {session.totalRounds}
          </p>
          <OwnScoreBadge nickname={me?.nickname ?? ''} score={me?.score ?? 0} fruitCounts={me?.fruitCounts ?? {}} />
          <FruitLegend />
          <p className="pick-feedback">{feedback ?? ' '}</p>
          <BoardGrid
            rows={session.boardRows}
            cols={session.boardCols}
            activeFruits={session.activeFruits}
            onCellClick={handleCellClick}
          />
          <Leaderboard players={session.players} highlightPlayerId={playerId} />
        </>
      )}

      {session.status === 'roundEnd' && (
        <div className="round-end-screen">
          <h1>Round {session.currentRound} complete!</h1>
          <p className="player-waiting">Waiting for the host to start round {session.currentRound + 1}…</p>
          <Leaderboard players={session.players} highlightPlayerId={playerId} />
        </div>
      )}

      {session.status === 'ended' && (
        <EndScreenPlayer
          standings={session.standings}
          winnerPlayerIds={session.winnerPlayerIds}
          playerId={playerId}
        />
      )}
    </div>
  );
}
