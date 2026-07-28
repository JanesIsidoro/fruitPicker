import { randomUUID, randomInt } from 'node:crypto';
import { FRUIT_EMOJIS } from '@fruitpicker/shared';
import type { PickFailureReason } from '@fruitpicker/shared';
import type { ActiveFruit, GameSession, Player } from './GameSession.js';

export function spawnFruit(session: GameSession): ActiveFruit {
  let row = randomInt(session.boardRows);
  let col = randomInt(session.boardCols);

  const previous = session.activeFruit;
  if (previous && session.boardRows * session.boardCols > 1) {
    while (row === previous.row && col === previous.col) {
      row = randomInt(session.boardRows);
      col = randomInt(session.boardCols);
    }
  }

  const emoji = FRUIT_EMOJIS[randomInt(FRUIT_EMOJIS.length)];
  const fruit: ActiveFruit = {
    fruitId: randomUUID(),
    row,
    col,
    emoji,
    spawnedAt: Date.now(),
  };
  session.activeFruit = fruit;
  return fruit;
}

export type PickResult = { ok: true; player: Player } | { ok: false; reason: PickFailureReason };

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
  if (!session.activeFruit) {
    return { ok: false, reason: 'NO_ACTIVE_FRUIT' };
  }
  if (session.activeFruit.fruitId !== fruitId) {
    return { ok: false, reason: 'FRUIT_ALREADY_CLAIMED' };
  }

  session.activeFruit = null;
  player.score += 1;
  return { ok: true, player };
}
