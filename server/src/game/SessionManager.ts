import { SESSION_ENDED_GRACE_MS, SESSION_IDLE_LOBBY_MS, SESSION_SWEEP_INTERVAL_MS } from '@fruitpicker/shared';
import { createGameSession, type GameSession } from './GameSession.js';

export class SessionManager {
  private sessions = new Map<string, GameSession>();
  private sweepInterval: NodeJS.Timeout | null = null;

  createSession(
    boardRows: number,
    boardCols: number,
    hostSocketId: string | null,
    totalRounds: number,
    roundDurationMs: number,
  ): GameSession {
    const session = createGameSession(boardRows, boardCols, hostSocketId, totalRounds, roundDurationMs);
    this.sessions.set(session.id, session);
    return session;
  }

  getSession(id: string): GameSession | undefined {
    return this.sessions.get(id);
  }

  removeSession(id: string): void {
    const session = this.sessions.get(id);
    if (!session) return;
    if (session.endTimer) clearTimeout(session.endTimer);
    if (session.spawnTimer) clearTimeout(session.spawnTimer);
    this.sessions.delete(id);
  }

  sweep(now: number = Date.now()): string[] {
    const removed: string[] = [];
    for (const session of this.sessions.values()) {
      const anyoneConnected = Array.from(session.players.values()).some((p) => p.connected);

      if (session.status === 'ended' && session.endedAt !== null && now - session.endedAt > SESSION_ENDED_GRACE_MS) {
        removed.push(session.id);
        continue;
      }
      if (
        (session.status === 'lobby' || session.status === 'roundEnd') &&
        !anyoneConnected &&
        now - session.lastActivityAt > SESSION_IDLE_LOBBY_MS
      ) {
        removed.push(session.id);
      }
    }
    for (const id of removed) this.removeSession(id);
    return removed;
  }

  startSweeping(onRemoved?: (id: string) => void): void {
    if (this.sweepInterval) return;
    this.sweepInterval = setInterval(() => {
      const removed = this.sweep();
      removed.forEach((id) => onRemoved?.(id));
    }, SESSION_SWEEP_INTERVAL_MS);
    this.sweepInterval.unref?.();
  }

  stopSweeping(): void {
    if (this.sweepInterval) {
      clearInterval(this.sweepInterval);
      this.sweepInterval = null;
    }
  }
}
