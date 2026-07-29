import { randomUUID, randomInt } from 'node:crypto';
import { CONCURRENT_FRUIT_COUNT, FRUIT_TYPES, FRUIT_POINTS } from '@fruitpicker/shared';
import type { PickFailureReason } from '@fruitpicker/shared';
import type { ActiveFruit, GameSession, Player } from './GameSession.js';

function randomEmptyCell(session: GameSession, occupied: Set<string>): { row: number; col: number } | null {
  const totalCells = session.boardRows * session.boardCols;
  if (occupied.size >= totalCells) return null;

  let row: number, col: number, key: string;
  do {
    row = randomInt(session.boardRows);
    col = randomInt(session.boardCols);
    key = `${row},${col}`;
  } while (occupied.has(key));
  return { row, col };
}

function spawnOne(session: GameSession): ActiveFruit | null {
  const occupied = new Set(session.activeFruits.map((f) => `${f.row},${f.col}`));
  const cell = randomEmptyCell(session, occupied);
  if (!cell) return null;

  const fruitType = FRUIT_TYPES[randomInt(FRUIT_TYPES.length)];
  const fruit: ActiveFruit = {
    fruitId: randomUUID(),
    row: cell.row,
    col: cell.col,
    emoji: fruitType.emoji,
    spawnedAt: Date.now(),
  };
  session.activeFruits.push(fruit);
  return fruit;
}

/**
 * Fills activeFruits up to CONCURRENT_FRUIT_COUNT (clamped to board capacity). Used at round
 * start to populate all slots at once. Returns only the newly-spawned fruits.
 */
export function spawnFruits(session: GameSession): ActiveFruit[] {
  const target = Math.min(CONCURRENT_FRUIT_COUNT, session.boardRows * session.boardCols);
  const spawned: ActiveFruit[] = [];
  while (session.activeFruits.length < target) {
    const fruit = spawnOne(session);
    if (!fruit) break;
    spawned.push(fruit);
  }
  return spawned;
}

/**
 * Spawns exactly one fruit to refill a single freed slot after a claim. Returns null if the
 * board has no empty cells left.
 */
export function spawnSingleFruit(session: GameSession): ActiveFruit | null {
  return spawnOne(session);
}

export type PickResult =
  | { ok: true; player: Player; emoji: string; points: number }
  | { ok: false; reason: PickFailureReason };

/**
 * Server-authoritative race resolution: trusts arrival order at this function, never
 * client-reported timestamps. Must run synchronously (no await before the mutation) so
 * Node's single-threaded event loop guarantees the first call for a given fruitId wins.
 */
export function resolvePick(session: GameSession, playerId: string, fruitId: string): PickResult {
  if (session.status !== 'playing') {
    return { ok: false, reason: 'GAME_NOT_ACTIVE' };
  }
  const player = session.players.get(playerId);
  if (!player) {
    return { ok: false, reason: 'NOT_A_PLAYER' };
  }
  if (session.activeFruits.length === 0) {
    return { ok: false, reason: 'NO_ACTIVE_FRUIT' };
  }
  const index = session.activeFruits.findIndex((f) => f.fruitId === fruitId);
  if (index === -1) {
    return { ok: false, reason: 'FRUIT_ALREADY_CLAIMED' };
  }

  const [claimed] = session.activeFruits.splice(index, 1);
  const points = FRUIT_POINTS[claimed.emoji] ?? 0;
  player.score += points;
  player.fruitCounts[claimed.emoji] = (player.fruitCounts[claimed.emoji] ?? 0) + 1;
  return { ok: true, player, emoji: claimed.emoji, points };
}
