import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { EVENTS, type GameStatus } from '@fruitpicker/shared';
import {
  playCountdownTick,
  playGameEnd,
  playPickClaimed,
  playRoundEnd,
  playRoundStart,
  playUiClick,
  startMusic,
  stopMusic,
  unlockAudio,
} from '../audio/soundEngine';
import { CountdownTimer } from '../components/host/CountdownTimer';
import { EndScreenHost } from '../components/host/EndScreenHost';
import { LobbyPlayerList } from '../components/host/LobbyPlayerList';
import { MuteToggle } from '../components/host/MuteToggle';
import { QrJoinPanel } from '../components/host/QrJoinPanel';
import { RoundEndScreen } from '../components/host/RoundEndScreen';
import { BoardGrid } from '../components/shared/BoardGrid';
import { FruitLegend } from '../components/shared/FruitLegend';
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

  // Background music plays for exactly the duration of 'playing' — cleanup is the literal
  // inverse of setup, so this is correct under StrictMode double-invoke and also stops the
  // music for free if the host page unmounts mid-round.
  useEffect(() => {
    if (session.status !== 'playing') return;
    startMusic();
    return () => stopMusic();
  }, [session.status]);

  // One-shot chime on each status transition.
  const prevStatusRef = useRef<GameStatus | null>(null);
  useEffect(() => {
    if (prevStatusRef.current !== session.status) {
      if (session.status === 'playing') playRoundStart();
      else if (session.status === 'roundEnd') playRoundEnd();
      else if (session.status === 'ended') playGameEnd();
    }
    prevStatusRef.current = session.status;
  }, [session.status]);

  // Blip whenever a new fruit is claimed.
  const lastClaimIdRef = useRef<string | null>(null);
  useEffect(() => {
    const id = session.lastClaim?.fruitId ?? null;
    if (id && id !== lastClaimIdRef.current) playPickClaimed();
    lastClaimIdRef.current = id;
  }, [session.lastClaim]);

  // Tick for the last 5 seconds of a round.
  const lastTickSecondRef = useRef<number | null>(null);
  useEffect(() => {
    if (session.status !== 'playing' || session.remainingMs == null) {
      lastTickSecondRef.current = null;
      return;
    }
    const secs = Math.ceil(session.remainingMs / 1000);
    if (secs >= 1 && secs <= 5 && secs !== lastTickSecondRef.current) {
      playCountdownTick();
      lastTickSecondRef.current = secs;
    }
  }, [session.status, session.remainingMs]);

  if (!sessionId) return null;

  const handleStartGame = () => {
    unlockAudio();
    playUiClick();
    socket.emit(EVENTS.HOST_START_GAME, { sessionId });
  };

  const handleNextRound = () => {
    unlockAudio();
    playUiClick();
    socket.emit(EVENTS.HOST_NEXT_ROUND, { sessionId });
  };

  return (
    <div className="host-page">
      <MuteToggle />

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
          <FruitLegend />
          <BoardGrid rows={session.boardRows} cols={session.boardCols} activeFruits={session.activeFruits} />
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
