import type { Socket } from 'socket.io';
import {
  EVENTS,
  FRUIT_CLAIM_DELAY_MS,
  MAX_PLAYERS,
  NICKNAME_MAX_LEN,
  NICKNAME_MIN_LEN,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@fruitpicker/shared';
import { createPlayer, touchSession } from '../game/GameSession.js';
import { resolvePick, spawnFruit } from '../game/fruitLogic.js';
import type { SessionManager } from '../game/SessionManager.js';
import {
  broadcastFruitClaimed,
  broadcastFruitSpawned,
  broadcastPlayersUpdated,
  buildSessionState,
  type IOServer,
} from './broadcast.js';

type IOSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function registerPlayerHandlers(io: IOServer, socket: IOSocket, sessionManager: SessionManager): void {
  socket.on(EVENTS.PLAYER_JOIN, (req, ack) => {
    const session = sessionManager.getSession(req.sessionId);
    if (!session) {
      ack({ ok: false, reason: 'SESSION_NOT_FOUND' });
      return;
    }

    if (req.existingPlayerId) {
      const existing = session.players.get(req.existingPlayerId);
      if (existing) {
        existing.socketId = socket.id;
        existing.connected = true;
        socket.join(session.id);
        socket.data.playerId = existing.id;
        socket.data.sessionId = session.id;
        touchSession(session);
        broadcastPlayersUpdated(io, session);
        ack({ ok: true, playerId: existing.id, nickname: existing.nickname });
        return;
      }
    }

    const nickname = req.nickname.trim();
    if (nickname.length < NICKNAME_MIN_LEN || nickname.length > NICKNAME_MAX_LEN) {
      ack({ ok: false, reason: 'INVALID_NICKNAME' });
      return;
    }
    if (session.status !== 'lobby') {
      ack({ ok: false, reason: 'GAME_ALREADY_STARTED' });
      return;
    }
    if (session.players.size >= MAX_PLAYERS) {
      ack({ ok: false, reason: 'SESSION_FULL' });
      return;
    }
    const nicknameTaken = Array.from(session.players.values()).some(
      (p) => p.nickname.toLowerCase() === nickname.toLowerCase(),
    );
    if (nicknameTaken) {
      ack({ ok: false, reason: 'DUPLICATE_NICKNAME' });
      return;
    }

    const player = createPlayer(nickname, socket.id);
    session.players.set(player.id, player);
    socket.join(session.id);
    socket.data.playerId = player.id;
    socket.data.sessionId = session.id;
    touchSession(session);

    broadcastPlayersUpdated(io, session);
    ack({ ok: true, playerId: player.id, nickname: player.nickname });
  });

  socket.on(EVENTS.PLAYER_PICK, (req, ack) => {
    const session = sessionManager.getSession(req.sessionId);
    if (!session) {
      ack({ ok: false, reason: 'GAME_NOT_ACTIVE' });
      return;
    }

    const result = resolvePick(session, req.playerId, req.fruitId);
    if (!result.ok) {
      ack({ ok: false, reason: result.reason });
      return;
    }

    touchSession(session);
    broadcastFruitClaimed(io, session, req.fruitId, result.player.id, result.player.nickname);
    ack({ ok: true });

    session.spawnTimer = setTimeout(() => {
      if (session.status !== 'playing') return;
      spawnFruit(session);
      broadcastFruitSpawned(io, session);
    }, FRUIT_CLAIM_DELAY_MS);
  });

  socket.on(EVENTS.SESSION_REQUEST_STATE, (req, ack) => {
    const session = sessionManager.getSession(req.sessionId);
    if (!session) {
      ack(null);
      return;
    }
    socket.join(session.id);
    ack(buildSessionState(session));
  });

  socket.on('disconnect', () => {
    const sessionId = socket.data.sessionId as string | undefined;
    const playerId = socket.data.playerId as string | undefined;
    if (!sessionId || !playerId) return;

    const session = sessionManager.getSession(sessionId);
    if (!session) return;

    const player = session.players.get(playerId);
    if (player && player.socketId === socket.id) {
      player.connected = false;
      broadcastPlayersUpdated(io, session);
    }
  });
}
