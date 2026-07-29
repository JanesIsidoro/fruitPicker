export const BOARD_ROWS = 5;
export const BOARD_COLS = 5;
export const DEFAULT_TOTAL_ROUNDS = 3;
export const DEFAULT_ROUND_DURATION_MS = 60 * 1000;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 10;
export const MIN_ROUND_DURATION_MS = 15 * 1000;
export const MAX_ROUND_DURATION_MS = 5 * 60 * 1000;
export const ROUND_DURATION_OPTIONS_MS = [15_000, 30_000, 45_000, 60_000, 90_000, 120_000, 180_000, 300_000];
export const NICKNAME_MAX_LEN = 20;
export const NICKNAME_MIN_LEN = 1;
export const FRUIT_CLAIM_DELAY_MS = 1200;
export const SESSION_ENDED_GRACE_MS = 5 * 60 * 1000;
export const SESSION_IDLE_LOBBY_MS = 15 * 60 * 1000;
export const SESSION_SWEEP_INTERVAL_MS = 30 * 1000;
export const CONCURRENT_FRUIT_COUNT = 3;

export interface FruitType {
  emoji: string;
  points: number;
}

export const FRUIT_TYPES: readonly FruitType[] = [
  { emoji: '🍇', points: 1 },
  { emoji: '🍓', points: 2 },
  { emoji: '🍎', points: 3 },
  { emoji: '🍊', points: 4 },
  { emoji: '🍑', points: 5 },
  { emoji: '🍌', points: 6 },
  { emoji: '🍍', points: 8 },
  { emoji: '🍉', points: 10 },
] as const;

export const FRUIT_EMOJIS = FRUIT_TYPES.map((f) => f.emoji);

export const FRUIT_POINTS: Readonly<Record<string, number>> = Object.fromEntries(
  FRUIT_TYPES.map((f) => [f.emoji, f.points]),
);
