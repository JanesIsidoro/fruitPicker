import type {
  ActiveFruitView,
  GameStatus,
  JoinFailureReason,
  PickFailureReason,
  PlayerView,
  StandingEntry,
} from './types.js';

export const EVENTS = {
  HOST_CREATE_SESSION: 'host:createSession',
  HOST_START_GAME: 'host:startGame',
  HOST_NEXT_ROUND: 'host:nextRound',
  PLAYER_JOIN: 'player:join',
  PLAYER_PICK: 'player:pick',
  SESSION_REQUEST_STATE: 'session:requestState',

  SESSION_PLAYERS_UPDATED: 'session:playersUpdated',
  SESSION_ERROR: 'session:error',
  SESSION_STATE: 'session:state',
  GAME_STARTED: 'game:started',
  FRUIT_SPAWNED: 'fruit:spawned',
  FRUIT_CLAIMED: 'fruit:claimed',
  ROUND_ENDED: 'round:ended',
  GAME_ENDED: 'game:ended',
} as const;

export interface HostCreateSessionRequest {
  boardRows?: number;
  boardCols?: number;
  totalRounds?: number;
  roundDurationMs?: number;
}

export interface HostCreateSessionResponse {
  sessionId: string;
  boardRows: number;
  boardCols: number;
  totalRounds: number;
  roundDurationMs: number;
  hostIp: string;
}

export interface HostStartGameRequest {
  sessionId: string;
}

export interface HostNextRoundRequest {
  sessionId: string;
}

export interface PlayerJoinRequest {
  sessionId: string;
  nickname: string;
  existingPlayerId?: string;
}

export type PlayerJoinResponse =
  | { ok: true; playerId: string; nickname: string }
  | { ok: false; reason: JoinFailureReason };

export interface PlayerPickRequest {
  sessionId: string;
  playerId: string;
  fruitId: string;
  clientSentAt: number;
}

export type PlayerPickResponse = { ok: true } | { ok: false; reason: PickFailureReason };

export interface SessionRequestStateRequest {
  sessionId: string;
}

export interface SessionPlayersUpdatedPayload {
  players: PlayerView[];
}

export interface SessionErrorPayload {
  message: string;
}

export interface SessionStatePayload {
  status: GameStatus;
  boardRows: number;
  boardCols: number;
  currentRound: number;
  totalRounds: number;
  roundDurationMs: number;
  players: PlayerView[];
  activeFruits: ActiveFruitView[];
  roundEndsAt: number | null;
  standings: StandingEntry[] | null;
  winnerPlayerIds: string[] | null;
}

export interface GameStartedPayload {
  roundEndsAt: number;
  boardRows: number;
  boardCols: number;
  currentRound: number;
  totalRounds: number;
}

export type FruitSpawnedPayload = ActiveFruitView[];

export interface FruitClaimedPayload {
  fruitId: string;
  emoji: string;
  points: number;
  winnerPlayerId: string;
  winnerNickname: string;
  players: PlayerView[];
}

export interface RoundEndedPayload {
  round: number;
  totalRounds: number;
  players: PlayerView[];
}

export interface GameEndedPayload {
  standings: StandingEntry[];
  winnerPlayerIds: string[];
}

export interface ClientToServerEvents {
  [EVENTS.HOST_CREATE_SESSION]: (
    req: HostCreateSessionRequest,
    ack: (res: HostCreateSessionResponse) => void,
  ) => void;
  [EVENTS.HOST_START_GAME]: (req: HostStartGameRequest) => void;
  [EVENTS.HOST_NEXT_ROUND]: (req: HostNextRoundRequest) => void;
  [EVENTS.PLAYER_JOIN]: (req: PlayerJoinRequest, ack: (res: PlayerJoinResponse) => void) => void;
  [EVENTS.PLAYER_PICK]: (req: PlayerPickRequest, ack: (res: PlayerPickResponse) => void) => void;
  [EVENTS.SESSION_REQUEST_STATE]: (
    req: SessionRequestStateRequest,
    ack: (res: SessionStatePayload | null) => void,
  ) => void;
}

export interface ServerToClientEvents {
  [EVENTS.SESSION_PLAYERS_UPDATED]: (payload: SessionPlayersUpdatedPayload) => void;
  [EVENTS.SESSION_ERROR]: (payload: SessionErrorPayload) => void;
  [EVENTS.GAME_STARTED]: (payload: GameStartedPayload) => void;
  [EVENTS.FRUIT_SPAWNED]: (payload: FruitSpawnedPayload) => void;
  [EVENTS.FRUIT_CLAIMED]: (payload: FruitClaimedPayload) => void;
  [EVENTS.ROUND_ENDED]: (payload: RoundEndedPayload) => void;
  [EVENTS.GAME_ENDED]: (payload: GameEndedPayload) => void;
}
