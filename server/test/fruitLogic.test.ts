import { describe, expect, it } from 'vitest';
import { CONCURRENT_FRUIT_COUNT, DEFAULT_ROUND_DURATION_MS, DEFAULT_TOTAL_ROUNDS, FRUIT_POINTS } from '@fruitpicker/shared';
import { createGameSession, createPlayer } from '../src/game/GameSession.js';
import { resolvePick, spawnFruits, spawnSingleFruit } from '../src/game/fruitLogic.js';

function newSession() {
  return createGameSession(5, 5, 'host-1', DEFAULT_TOTAL_ROUNDS, DEFAULT_ROUND_DURATION_MS);
}

function playingSession() {
  const session = newSession();
  session.status = 'playing';
  return session;
}

describe('spawnSingleFruit / spawnFruits', () => {
  it('produces coordinates within board bounds', () => {
    for (let i = 0; i < 50; i++) {
      const session = playingSession();
      const fruit = spawnSingleFruit(session)!;
      expect(fruit.row).toBeGreaterThanOrEqual(0);
      expect(fruit.row).toBeLessThan(session.boardRows);
      expect(fruit.col).toBeGreaterThanOrEqual(0);
      expect(fruit.col).toBeLessThan(session.boardCols);
    }
  });

  it('assigns a fresh fruitId for each spawned fruit', () => {
    const session = playingSession();
    const first = spawnSingleFruit(session)!;
    const second = spawnSingleFruit(session)!;
    expect(second.fruitId).not.toBe(first.fruitId);
  });

  it('adds the newly spawned fruit to session.activeFruits', () => {
    const session = playingSession();
    const fruit = spawnSingleFruit(session)!;
    expect(session.activeFruits).toContainEqual(fruit);
  });

  it('spawnFruits fills up to CONCURRENT_FRUIT_COUNT distinct, non-overlapping cells', () => {
    const session = playingSession();
    const spawned = spawnFruits(session);

    expect(spawned.length).toBe(CONCURRENT_FRUIT_COUNT);
    expect(session.activeFruits.length).toBe(CONCURRENT_FRUIT_COUNT);
    const cellKeys = session.activeFruits.map((f) => `${f.row},${f.col}`);
    expect(new Set(cellKeys).size).toBe(cellKeys.length);
  });

  it('does not spawn more fruit than the board has cells', () => {
    const session = createGameSession(1, 2, 'host-1', DEFAULT_TOTAL_ROUNDS, DEFAULT_ROUND_DURATION_MS);
    session.status = 'playing';

    const spawned = spawnFruits(session);

    expect(spawned.length).toBe(2);
    expect(session.activeFruits.length).toBe(2);
  });
});

describe('resolvePick', () => {
  it('the first pick for the active fruitId wins and awards the correct points and fruit count', () => {
    const session = playingSession();
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);
    const fruit = spawnSingleFruit(session)!;

    const result = resolvePick(session, player.id, fruit.fruitId);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.emoji).toBe(fruit.emoji);
      expect(result.points).toBe(FRUIT_POINTS[fruit.emoji]);
    }
    expect(player.score).toBe(FRUIT_POINTS[fruit.emoji]);
    expect(player.fruitCounts[fruit.emoji]).toBe(1);
    expect(session.activeFruits).toEqual([]);
  });

  it('rejects a second pick for the same fruitId after it has already been claimed', () => {
    const session = playingSession();
    const ana = createPlayer('Ana', 'socket-1');
    const bo = createPlayer('Bo', 'socket-2');
    session.players.set(ana.id, ana);
    session.players.set(bo.id, bo);
    const fruit = spawnSingleFruit(session)!;

    const first = resolvePick(session, ana.id, fruit.fruitId);
    const second = resolvePick(session, bo.id, fruit.fruitId);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe('NO_ACTIVE_FRUIT');
    expect(ana.score).toBe(FRUIT_POINTS[fruit.emoji]);
    expect(bo.score).toBe(0);
  });

  it('rejects a pick for a fruitId that is no longer active while other fruits remain on the board', () => {
    const session = playingSession();
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);
    const first = spawnSingleFruit(session)!;
    spawnSingleFruit(session)!;

    resolvePick(session, player.id, first.fruitId);
    const result = resolvePick(session, player.id, first.fruitId);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('FRUIT_ALREADY_CLAIMED');
    expect(session.activeFruits.length).toBe(1);
  });

  it('rejects any pick when there are no active fruits', () => {
    const session = playingSession();
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);

    const result = resolvePick(session, player.id, 'whatever-fruit-id');

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('NO_ACTIVE_FRUIT');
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
    const fruit = spawnSingleFruit(session)!;

    const result = resolvePick(session, 'not-a-real-player-id', fruit.fruitId);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('NOT_A_PLAYER');
  });
});
