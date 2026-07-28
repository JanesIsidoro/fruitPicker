import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUND_DURATION_MS, DEFAULT_TOTAL_ROUNDS } from '@fruitpicker/shared';
import { createGameSession, createPlayer } from '../src/game/GameSession.js';
import { resolvePick, spawnFruit } from '../src/game/fruitLogic.js';

function newSession() {
  return createGameSession(5, 5, 'host-1', DEFAULT_TOTAL_ROUNDS, DEFAULT_ROUND_DURATION_MS);
}

function playingSession() {
  const session = newSession();
  session.status = 'playing';
  return session;
}

describe('spawnFruit', () => {
  it('produces coordinates within board bounds', () => {
    const session = playingSession();
    for (let i = 0; i < 50; i++) {
      const fruit = spawnFruit(session);
      expect(fruit.row).toBeGreaterThanOrEqual(0);
      expect(fruit.row).toBeLessThan(session.boardRows);
      expect(fruit.col).toBeGreaterThanOrEqual(0);
      expect(fruit.col).toBeLessThan(session.boardCols);
    }
  });

  it('assigns a fresh fruitId different from the previous fruit', () => {
    const session = playingSession();
    const first = spawnFruit(session);
    const second = spawnFruit(session);
    expect(second.fruitId).not.toBe(first.fruitId);
  });

  it('sets the session activeFruit to the newly spawned fruit', () => {
    const session = playingSession();
    const fruit = spawnFruit(session);
    expect(session.activeFruit).toEqual(fruit);
  });
});

describe('resolvePick', () => {
  it('the first pick for the active fruitId wins and increments the correct player once', () => {
    const session = playingSession();
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);
    const fruit = spawnFruit(session);

    const result = resolvePick(session, player.id, fruit.fruitId);

    expect(result.ok).toBe(true);
    expect(player.score).toBe(1);
    expect(session.activeFruit).toBeNull();
  });

  it('rejects a second pick for the same fruitId after it has already been claimed', () => {
    const session = playingSession();
    const ana = createPlayer('Ana', 'socket-1');
    const bo = createPlayer('Bo', 'socket-2');
    session.players.set(ana.id, ana);
    session.players.set(bo.id, bo);
    const fruit = spawnFruit(session);

    const first = resolvePick(session, ana.id, fruit.fruitId);
    const second = resolvePick(session, bo.id, fruit.fruitId);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe('NO_ACTIVE_FRUIT');
    expect(ana.score).toBe(1);
    expect(bo.score).toBe(0);
  });

  it('rejects a pick for a stale fruitId from before the newest spawn', () => {
    const session = playingSession();
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);
    const staleFruit = spawnFruit(session);
    const freshFruit = spawnFruit(session);

    const result = resolvePick(session, player.id, staleFruit.fruitId);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('FRUIT_ALREADY_CLAIMED');
    expect(player.score).toBe(0);
    expect(session.activeFruit?.fruitId).toBe(freshFruit.fruitId);
  });

  it('rejects any pick when the game is not in playing status', () => {
    const session = newSession();
    session.status = 'ended';
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);

    const result = resolvePick(session, player.id, 'whatever-fruit-id');

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('GAME_NOT_ACTIVE');
    expect(player.score).toBe(0);
  });

  it('rejects a pick from an unknown playerId', () => {
    const session = playingSession();
    const fruit = spawnFruit(session);

    const result = resolvePick(session, 'not-a-real-player-id', fruit.fruitId);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('NOT_A_PLAYER');
  });
});
