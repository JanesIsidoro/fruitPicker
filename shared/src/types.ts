export type GameStatus = 'lobby' | 'playing' | 'roundEnd' | 'ended';

export interface PlayerView {
  id: string;
  nickname: string;
  score: number;
  fruitCounts: Record<string, number>;
  connected: boolean;
}

export interface ActiveFruitView {
  fruitId: string;
  row: number;
  col: number;
  emoji: string;
  spawnedAt: number;
}

export interface StandingEntry {
  playerId: string;
  nickname: string;
  score: number;
  fruitCounts: Record<string, number>;
  rank: number;
}

export type JoinFailureReason =
  | 'SESSION_NOT_FOUND'
  | 'GAME_ALREADY_STARTED'
  | 'DUPLICATE_NICKNAME'
  | 'INVALID_NICKNAME';

export type PickFailureReason = 'GAME_NOT_ACTIVE' | 'NO_ACTIVE_FRUIT' | 'FRUIT_ALREADY_CLAIMED' | 'NOT_A_PLAYER';
