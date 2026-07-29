import type { Socket } from 'socket.io';
import {
  BOARD_COLS,
  BOARD_ROWS,
  DEFAULT_ROUND_DURATION_MS,
  DEFAULT_TOTAL_ROUNDS,
  EVENTS,
  MAX_ROUNDS,
  MAX_ROUND_DURATION_MS,
  MIN_ROUNDS,
  MIN_ROUND_DURATION_MS,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@fruitpicker/shared';
import { HOST_IP } from '../config.js';
import { touchSession } from '../game/GameSession.js';
import { spawnFruits } from '../game/fruitLogic.js';
import { endCurrentRound, startRound } from '../game/timer.js';
import type { GameSession } from '../game/GameSession.js';
import type { SessionManager } from '../game/SessionManager.js';
import {
  broadcastFruitSpawned,
  broadcastGameEnded,
  broadcastGameStarted,
  broadcastRoundEnded,
  broadcastSessionError,
  type IOServer,
} from './broadcast.js';

type IOSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function beginRound(io: IOServer, session: GameSession): void {
  startRound(session, (endedSession) => handleRoundTimeout(io, endedSession));
  broadcastGameStarted(io, session);
  const fruits = spawnFruits(session);
  broadcastFruitSpawned(io, session, fruits);
}

function handleRoundTimeout(io: IOServer, session: GameSession): void {
  const { isFinalRound } = endCurrentRound(session);
  if (isFinalRound) {
    broadcastGameEnded(io, session);
  } else {
    broadcastRoundEnded(io, session);
  }
}

export function registerHostHandlers(io: IOServer, socket: IOSocket, sessionManager: SessionManager): void {
  socket.on(EVENTS.HOST_CREATE_SESSION, (req, ack) => {
    const boardRows = req.boardRows && req.boardRows > 0 ? req.boardRows : BOARD_ROWS;
    const boardCols = req.boardCols && req.boardCols > 0 ? req.boardCols : BOARD_COLS;
    const totalRounds = clamp(Math.round(req.totalRounds ?? DEFAULT_TOTAL_ROUNDS), MIN_ROUNDS, MAX_ROUNDS);
    const roundDurationMs = clamp(
      req.roundDurationMs ?? DEFAULT_ROUND_DURATION_MS,
      MIN_ROUND_DURATION_MS,
      MAX_ROUND_DURATION_MS,
    );

    const session = sessionManager.createSession(boardRows, boardCols, socket.id, totalRounds, roundDurationMs);
    socket.join(session.id);
    socket.data.hostOfSessionId = session.id;

    ack({ sessionId: session.id, boardRows, boardCols, totalRounds, roundDurationMs, hostIp: HOST_IP });
  });

  socket.on(EVENTS.HOST_START_GAME, (req) => {
    const session = sessionManager.getSession(req.sessionId);
    if (!session) return;
    if (session.hostSocketId !== socket.id) return;
    if (session.status !== 'lobby') return;
    if (session.players.size === 0) {
      broadcastSessionError(io, session, 'Need at least one player before starting.');
      return;
    }

    touchSession(session);
    session.currentRound = 1;
    beginRound(io, session);
  });

  socket.on(EVENTS.HOST_NEXT_ROUND, (req) => {
    const session = sessionManager.getSession(req.sessionId);
    if (!session) return;
    if (session.hostSocketId !== socket.id) return;
    if (session.status !== 'roundEnd') return;

    touchSession(session);
    session.currentRound += 1;
    beginRound(io, session);
  });
}
