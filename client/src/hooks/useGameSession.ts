import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_ROUND_DURATION_MS,
  DEFAULT_TOTAL_ROUNDS,
  EVENTS,
  type ActiveFruitView,
  type GameStatus,
  type PlayerView,
  type StandingEntry,
} from '@fruitpicker/shared';
import { socket } from '../socket';

export interface LastClaim {
  fruitId: string;
  winnerPlayerId: string;
  winnerNickname: string;
}

interface GameSessionState {
  status: GameStatus;
  boardRows: number;
  boardCols: number;
  currentRound: number;
  totalRounds: number;
  roundDurationMs: number;
  players: PlayerView[];
  activeFruit: ActiveFruitView | null;
  roundEndsAt: number | null;
  standings: StandingEntry[] | null;
  winnerPlayerIds: string[] | null;
  lastClaim: LastClaim | null;
  errorMessage: string | null;
}

const initialState: GameSessionState = {
  status: 'lobby',
  boardRows: 5,
  boardCols: 5,
  currentRound: 0,
  totalRounds: DEFAULT_TOTAL_ROUNDS,
  roundDurationMs: DEFAULT_ROUND_DURATION_MS,
  players: [],
  activeFruit: null,
  roundEndsAt: null,
  standings: null,
  winnerPlayerIds: null,
  lastClaim: null,
  errorMessage: null,
};

export function useGameSession(sessionId: string | undefined) {
  const [state, setState] = useState<GameSessionState>(initialState);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [connected, setConnected] = useState(socket.connected);

  const requestState = useCallback(() => {
    if (!sessionId) return;
    socket.emit(EVENTS.SESSION_REQUEST_STATE, { sessionId }, (res) => {
      if (!res) return;
      setState((prev) => ({
        ...prev,
        status: res.status,
        boardRows: res.boardRows,
        boardCols: res.boardCols,
        currentRound: res.currentRound,
        totalRounds: res.totalRounds,
        roundDurationMs: res.roundDurationMs,
        players: res.players,
        activeFruit: res.activeFruit,
        roundEndsAt: res.roundEndsAt,
        standings: res.standings,
        winnerPlayerIds: res.winnerPlayerIds,
      }));
    });
  }, [sessionId]);

  useEffect(() => {
    socket.connect();

    const onConnect = () => {
      setConnected(true);
      requestState();
    };
    const onDisconnect = () => setConnected(false);
    const onPlayersUpdated = (payload: { players: PlayerView[] }) =>
      setState((p) => ({ ...p, players: payload.players }));
    const onGameStarted = (payload: {
      roundEndsAt: number;
      boardRows: number;
      boardCols: number;
      currentRound: number;
      totalRounds: number;
    }) =>
      setState((p) => ({
        ...p,
        status: 'playing',
        roundEndsAt: payload.roundEndsAt,
        boardRows: payload.boardRows,
        boardCols: payload.boardCols,
        currentRound: payload.currentRound,
        totalRounds: payload.totalRounds,
        standings: null,
        winnerPlayerIds: null,
        lastClaim: null,
      }));
    const onFruitSpawned = (fruit: ActiveFruitView) =>
      setState((p) => ({ ...p, activeFruit: fruit, lastClaim: null }));
    const onFruitClaimed = (payload: {
      fruitId: string;
      winnerPlayerId: string;
      winnerNickname: string;
      players: PlayerView[];
    }) =>
      setState((p) => ({
        ...p,
        activeFruit: null,
        players: payload.players,
        lastClaim: {
          fruitId: payload.fruitId,
          winnerPlayerId: payload.winnerPlayerId,
          winnerNickname: payload.winnerNickname,
        },
      }));
    const onRoundEnded = (payload: { round: number; totalRounds: number; players: PlayerView[] }) =>
      setState((p) => ({
        ...p,
        status: 'roundEnd',
        activeFruit: null,
        currentRound: payload.round,
        totalRounds: payload.totalRounds,
        players: payload.players,
      }));
    const onGameEnded = (payload: { standings: StandingEntry[]; winnerPlayerIds: string[] }) =>
      setState((p) => ({
        ...p,
        status: 'ended',
        activeFruit: null,
        standings: payload.standings,
        winnerPlayerIds: payload.winnerPlayerIds,
      }));
    const onSessionError = (payload: { message: string }) =>
      setState((p) => ({ ...p, errorMessage: payload.message }));

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(EVENTS.SESSION_PLAYERS_UPDATED, onPlayersUpdated);
    socket.on(EVENTS.GAME_STARTED, onGameStarted);
    socket.on(EVENTS.FRUIT_SPAWNED, onFruitSpawned);
    socket.on(EVENTS.FRUIT_CLAIMED, onFruitClaimed);
    socket.on(EVENTS.ROUND_ENDED, onRoundEnded);
    socket.on(EVENTS.GAME_ENDED, onGameEnded);
    socket.on(EVENTS.SESSION_ERROR, onSessionError);

    if (socket.connected) requestState();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(EVENTS.SESSION_PLAYERS_UPDATED, onPlayersUpdated);
      socket.off(EVENTS.GAME_STARTED, onGameStarted);
      socket.off(EVENTS.FRUIT_SPAWNED, onFruitSpawned);
      socket.off(EVENTS.FRUIT_CLAIMED, onFruitClaimed);
      socket.off(EVENTS.ROUND_ENDED, onRoundEnded);
      socket.off(EVENTS.GAME_ENDED, onGameEnded);
      socket.off(EVENTS.SESSION_ERROR, onSessionError);
    };
  }, [sessionId, requestState]);

  useEffect(() => {
    if (state.status !== 'playing' || !state.roundEndsAt) {
      setRemainingMs(null);
      return;
    }
    const tick = () => setRemainingMs(Math.max(0, state.roundEndsAt! - Date.now()));
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [state.status, state.roundEndsAt]);

  return { ...state, remainingMs, connected };
}
