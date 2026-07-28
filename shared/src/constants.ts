export const BOARD_ROWS = 5;
export const BOARD_COLS = 5;
export const DEFAULT_TOTAL_ROUNDS = 3;
export const DEFAULT_ROUND_DURATION_MS = 60 * 1000;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 10;
export const MIN_ROUND_DURATION_MS = 15 * 1000;
export const MAX_ROUND_DURATION_MS = 5 * 60 * 1000;
export const ROUND_DURATION_OPTIONS_MS = [15_000, 30_000, 45_000, 60_000, 90_000, 120_000, 180_000, 300_000];
export const MAX_PLAYERS = 12;
export const NICKNAME_MAX_LEN = 20;
export const NICKNAME_MIN_LEN = 1;
export const FRUIT_CLAIM_DELAY_MS = 1200;
export const SESSION_ENDED_GRACE_MS = 5 * 60 * 1000;
export const SESSION_IDLE_LOBBY_MS = 15 * 60 * 1000;
export const SESSION_SWEEP_INTERVAL_MS = 30 * 1000;

export const FRUIT_EMOJIS = ['🍎', '🍌', '🍊', '🍇', '🍓', '🍍', '🍑', '🍉'] as const;
