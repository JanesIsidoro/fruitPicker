import type { StandingEntry } from '@fruitpicker/shared';
import type { GameSession } from './GameSession.js';

export function startRound(session: GameSession, onRoundTimeout: (session: GameSession) => void): void {
  session.status = 'playing';
  session.roundEndsAt = Date.now() + session.roundDurationMs;
  if (session.endTimer) clearTimeout(session.endTimer);
  session.endTimer = setTimeout(() => onRoundTimeout(session), session.roundDurationMs);
}

/**
 * Called when a round's timer fires — always server-scheduled, never client-triggered, so a
 * late player:pick right at the buzzer can't sneak in an extra point. Moves the session to
 * 'roundEnd' (more rounds remain) or 'ended' (this was the last round) and reports which,
 * so the caller knows whether to broadcast round:ended or game:ended.
 */
export function endCurrentRound(session: GameSession): { isFinalRound: boolean } {
  if (session.status === 'ended') return { isFinalRound: true };

  session.activeFruits = [];
  if (session.endTimer) {
    clearTimeout(session.endTimer);
    session.endTimer = null;
  }
  if (session.spawnTimer) {
    clearTimeout(session.spawnTimer);
    session.spawnTimer = null;
  }

  const isFinalRound = session.currentRound >= session.totalRounds;
  if (isFinalRound) {
    session.status = 'ended';
    session.endedAt = Date.now();
  } else {
    session.status = 'roundEnd';
  }

  return { isFinalRound };
}

export function computeStandings(session: GameSession): {
  standings: StandingEntry[];
  winnerPlayerIds: string[];
} {
  const players = Array.from(session.players.values());
  const sorted = [...players].sort(
    (a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname),
  );

  let rank = 0;
  let prevScore: number | null = null;
  const standings: StandingEntry[] = sorted.map((p, idx) => {
    if (prevScore === null || p.score !== prevScore) {
      rank = idx + 1;
      prevScore = p.score;
    }
    return { playerId: p.id, nickname: p.nickname, score: p.score, fruitCounts: { ...p.fruitCounts }, rank };
  });

  const topScore = sorted.length > 0 ? sorted[0].score : 0;
  const winnerPlayerIds = sorted.filter((p) => p.score === topScore).map((p) => p.id);

  return { standings, winnerPlayerIds };
}
