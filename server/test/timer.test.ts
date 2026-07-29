import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FRUIT_POINTS } from '@fruitpicker/shared';
import { createGameSession, createPlayer } from '../src/game/GameSession.js';
import { resolvePick, spawnSingleFruit } from '../src/game/fruitLogic.js';
import { computeStandings, endCurrentRound, startRound } from '../src/game/timer.js';

const ROUND_DURATION_MS = 60_000;

function newSession(totalRounds = 1) {
  return createGameSession(5, 5, 'host-1', totalRounds, ROUND_DURATION_MS);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('startRound', () => {
  it('computes roundEndsAt as exactly start time plus the session round duration', () => {
    const session = newSession();
    const now = Date.now();
    vi.setSystemTime(now);

    startRound(session, () => {});

    expect(session.status).toBe('playing');
    expect(session.roundEndsAt).toBe(now + ROUND_DURATION_MS);
  });

  it('calls onRoundTimeout exactly once when the scheduled timeout fires', () => {
    const session = newSession();
    const onRoundTimeout = vi.fn();
    startRound(session, onRoundTimeout);

    vi.advanceTimersByTime(ROUND_DURATION_MS);

    expect(onRoundTimeout).toHaveBeenCalledTimes(1);
  });
});

describe('endCurrentRound — single-round game (legacy default)', () => {
  it('ends the game outright when there is only one round total', () => {
    const session = newSession(1);
    session.currentRound = 1;
    startRound(session, () => {});

    vi.advanceTimersByTime(ROUND_DURATION_MS);
    const { isFinalRound } = endCurrentRound(session);

    expect(isFinalRound).toBe(true);
    expect(session.status).toBe('ended');
    expect(session.activeFruits).toEqual([]);
  });
});

describe('endCurrentRound — multi-round game', () => {
  it('transitions to roundEnd (not ended) when more rounds remain', () => {
    const session = newSession(3);
    session.currentRound = 1;
    startRound(session, () => {});

    const { isFinalRound } = endCurrentRound(session);

    expect(isFinalRound).toBe(false);
    expect(session.status).toBe('roundEnd');
    expect(session.activeFruits).toEqual([]);
  });

  it('ends the game only once currentRound reaches totalRounds', () => {
    const session = newSession(3);

    session.currentRound = 1;
    startRound(session, () => {});
    expect(endCurrentRound(session).isFinalRound).toBe(false);
    expect(session.status).toBe('roundEnd');

    session.currentRound = 2;
    startRound(session, () => {});
    expect(endCurrentRound(session).isFinalRound).toBe(false);
    expect(session.status).toBe('roundEnd');

    session.currentRound = 3;
    startRound(session, () => {});
    expect(endCurrentRound(session).isFinalRound).toBe(true);
    expect(session.status).toBe('ended');
  });

  it('preserves cumulative player scores across round transitions', () => {
    const session = newSession(2);
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);

    session.currentRound = 1;
    startRound(session, () => {});
    const fruit = spawnSingleFruit(session)!;
    resolvePick(session, player.id, fruit.fruitId);
    endCurrentRound(session);

    expect(player.score).toBe(FRUIT_POINTS[fruit.emoji]);
    expect(session.status).toBe('roundEnd');

    session.currentRound = 2;
    startRound(session, () => {});
    const fruit2 = spawnSingleFruit(session)!;
    resolvePick(session, player.id, fruit2.fruitId);
    endCurrentRound(session);

    expect(player.score).toBe(FRUIT_POINTS[fruit.emoji] + FRUIT_POINTS[fruit2.emoji]);
    expect(session.status).toBe('ended');
  });

  it('rejects a player:pick that arrives after endCurrentRound has already fired', () => {
    const session = newSession(3);
    session.currentRound = 1;
    startRound(session, () => {});
    const player = createPlayer('Ana', 'socket-1');
    session.players.set(player.id, player);
    const fruit = spawnSingleFruit(session)!;

    endCurrentRound(session);
    const result = resolvePick(session, player.id, fruit.fruitId);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('GAME_NOT_ACTIVE');
    expect(player.score).toBe(0);
  });
});

describe('computeStandings', () => {
  it('sorts players strictly by score descending', () => {
    const session = newSession();
    const ana = createPlayer('Ana', 's1');
    ana.score = 3;
    const bo = createPlayer('Bo', 's2');
    bo.score = 5;
    const cy = createPlayer('Cy', 's3');
    cy.score = 1;
    [ana, bo, cy].forEach((p) => session.players.set(p.id, p));

    const { standings, winnerPlayerIds } = computeStandings(session);

    expect(standings.map((s) => s.nickname)).toEqual(['Bo', 'Ana', 'Cy']);
    expect(winnerPlayerIds).toEqual([bo.id]);
  });

  it('gives tied players the same rank and lists all of them as joint winners', () => {
    const session = newSession();
    const ana = createPlayer('Ana', 's1');
    ana.score = 4;
    const bo = createPlayer('Bo', 's2');
    bo.score = 4;
    const cy = createPlayer('Cy', 's3');
    cy.score = 2;
    [ana, bo, cy].forEach((p) => session.players.set(p.id, p));

    const { standings, winnerPlayerIds } = computeStandings(session);

    const anaEntry = standings.find((s) => s.nickname === 'Ana')!;
    const boEntry = standings.find((s) => s.nickname === 'Bo')!;
    const cyEntry = standings.find((s) => s.nickname === 'Cy')!;

    expect(anaEntry.rank).toBe(1);
    expect(boEntry.rank).toBe(1);
    expect(cyEntry.rank).toBe(3);
    expect(new Set(winnerPlayerIds)).toEqual(new Set([ana.id, bo.id]));
  });
});
