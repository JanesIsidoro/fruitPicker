import type { Server } from 'socket.io';
import {
  EVENTS,
  type ClientToServerEvents,
  type PlayerView,
  type ServerToClientEvents,
  type SessionStatePayload,
} from '@fruitpicker/shared';
import type { ActiveFruit, GameSession } from '../game/GameSession.js';
import { computeStandings } from '../game/timer.js';

export type IOServer = Server<ClientToServerEvents, ServerToClientEvents>;

export function toPlayerViews(session: GameSession): PlayerView[] {
  return Array.from(session.players.values()).map((p) => ({
    id: p.id,
    nickname: p.nickname,
    score: p.score,
    fruitCounts: { ...p.fruitCounts },
    connected: p.connected,
  }));
}

export function broadcastPlayersUpdated(io: IOServer, session: GameSession): void {
  io.to(session.id).emit(EVENTS.SESSION_PLAYERS_UPDATED, { players: toPlayerViews(session) });
}

export function broadcastGameStarted(io: IOServer, session: GameSession): void {
  io.to(session.id).emit(EVENTS.GAME_STARTED, {
    roundEndsAt: session.roundEndsAt as number,
    boardRows: session.boardRows,
    boardCols: session.boardCols,
    currentRound: session.currentRound,
    totalRounds: session.totalRounds,
  });
}

export function broadcastFruitSpawned(io: IOServer, session: GameSession, fruits: ActiveFruit[]): void {
  if (fruits.length === 0) return;
  io.to(session.id).emit(EVENTS.FRUIT_SPAWNED, fruits);
}

export function broadcastFruitClaimed(
  io: IOServer,
  session: GameSession,
  fruitId: string,
  emoji: string,
  points: number,
  winnerPlayerId: string,
  winnerNickname: string,
): void {
  io.to(session.id).emit(EVENTS.FRUIT_CLAIMED, {
    fruitId,
    emoji,
    points,
    winnerPlayerId,
    winnerNickname,
    players: toPlayerViews(session),
  });
}

export function broadcastRoundEnded(io: IOServer, session: GameSession): void {
  io.to(session.id).emit(EVENTS.ROUND_ENDED, {
    round: session.currentRound,
    totalRounds: session.totalRounds,
    players: toPlayerViews(session),
  });
}

export function broadcastGameEnded(io: IOServer, session: GameSession): void {
  const { standings, winnerPlayerIds } = computeStandings(session);
  io.to(session.id).emit(EVENTS.GAME_ENDED, { standings, winnerPlayerIds });
}

export function broadcastSessionError(io: IOServer, session: GameSession, message: string): void {
  io.to(session.id).emit(EVENTS.SESSION_ERROR, { message });
}

export function buildSessionState(session: GameSession): SessionStatePayload {
  const ended = session.status === 'ended';
  const { standings, winnerPlayerIds } = ended
    ? computeStandings(session)
    : { standings: null, winnerPlayerIds: null };
  return {
    status: session.status,
    boardRows: session.boardRows,
    boardCols: session.boardCols,
    currentRound: session.currentRound,
    totalRounds: session.totalRounds,
    roundDurationMs: session.roundDurationMs,
    players: toPlayerViews(session),
    activeFruits: session.activeFruits,
    roundEndsAt: session.roundEndsAt,
    standings,
    winnerPlayerIds,
  };
}
