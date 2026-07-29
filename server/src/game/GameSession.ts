import { randomUUID, randomInt } from 'node:crypto';
import { FRUIT_TYPES } from '@fruitpicker/shared';
import type { GameStatus } from '@fruitpicker/shared';

export interface Player {
  id: string;
  socketId: string | null;
  nickname: string;
  score: number;
  fruitCounts: Record<string, number>;
  connected: boolean;
}

export interface ActiveFruit {
  fruitId: string;
  row: number;
  col: number;
  emoji: string;
  spawnedAt: number;
}

export interface GameSession {
  id: string;
  status: GameStatus;
  hostSocketId: string | null;
  boardRows: number;
  boardCols: number;
  totalRounds: number;
  currentRound: number;
  roundDurationMs: number;
  players: Map<string, Player>;
  activeFruits: ActiveFruit[];
  roundEndsAt: number | null;
  endedAt: number | null;
  endTimer: NodeJS.Timeout | null;
  spawnTimer: NodeJS.Timeout | null;
  createdAt: number;
  lastActivityAt: number;
}

// Excludes visually ambiguous characters (0/O, 1/I/L) so a code read off a screen is unambiguous.
const SESSION_ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SESSION_ID_LENGTH = 6;

export function generateSessionId(): string {
  let id = '';
  for (let i = 0; i < SESSION_ID_LENGTH; i++) {
    id += SESSION_ID_ALPHABET[randomInt(SESSION_ID_ALPHABET.length)];
  }
  return id;
}

export function createGameSession(
  boardRows: number,
  boardCols: number,
  hostSocketId: string | null,
  totalRounds: number,
  roundDurationMs: number,
): GameSession {
  const now = Date.now();
  return {
    id: generateSessionId(),
    status: 'lobby',
    hostSocketId,
    boardRows,
    boardCols,
    totalRounds,
    currentRound: 0,
    roundDurationMs,
    players: new Map(),
    activeFruits: [],
    roundEndsAt: null,
    endedAt: null,
    endTimer: null,
    spawnTimer: null,
    createdAt: now,
    lastActivityAt: now,
  };
}

function createEmptyFruitCounts(): Record<string, number> {
  return Object.fromEntries(FRUIT_TYPES.map((f) => [f.emoji, 0]));
}

export function createPlayer(nickname: string, socketId: string | null): Player {
  return {
    id: randomUUID(),
    socketId,
    nickname,
    score: 0,
    fruitCounts: createEmptyFruitCounts(),
    connected: true,
  };
}

export function touchSession(session: GameSession): void {
  session.lastActivityAt = Date.now();
}
