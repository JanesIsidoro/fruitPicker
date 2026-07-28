export type GameStatus = 'lobby' | 'playing' | 'roundEnd' | 'ended';

export interface PlayerView {
  id: string;
  nickname: string;
  score: number;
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
  rank: number;
}

export type JoinFailureReason =
  | 'SESSION_NOT_FOUND'
  | 'GAME_ALREADY_STARTED'
  | 'SESSION_FULL'
  | 'DUPLICATE_NICKNAME'
  | 'INVALID_NICKNAME';

export type PickFailureReason = 'GAME_NOT_ACTIVE' | 'NO_ACTIVE_FRUIT' | 'FRUIT_ALREADY_CLAIMED' | 'NOT_A_PLAYER';
