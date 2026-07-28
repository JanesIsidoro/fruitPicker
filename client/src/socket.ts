import { io, Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@fruitpicker/shared';

// Explicit override (for a split client/server deployment), else in dev the server runs on
// its own port on the same LAN host, else (production) client and server are the same
// single service, so same-origin is correct.
const explicitServerUrl = import.meta.env.VITE_SERVER_URL as string | undefined;
export const SERVER_URL = explicitServerUrl
  ? explicitServerUrl
  : import.meta.env.DEV
    ? `${window.location.protocol}//${window.location.hostname}:${import.meta.env.VITE_SERVER_PORT ?? '3001'}`
    : window.location.origin;

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SERVER_URL, {
  autoConnect: false,
});
