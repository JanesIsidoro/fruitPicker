import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@fruitpicker/shared';
import { CORS_ORIGIN, HOST_IP, PORT } from './config.js';
import { SessionManager } from './game/SessionManager.js';
import { healthRouter } from './routes/health.js';
import { registerHostHandlers } from './sockets/registerHostHandlers.js';
import { registerPlayerHandlers } from './sockets/registerPlayerHandlers.js';

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(healthRouter);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistPath = path.resolve(__dirname, '../../client/dist');

// In production the client is built and served from the same process/origin as the
// Socket.IO server — no CORS or LAN-IP discovery needed. In local dev the client runs
// on its own Vite dev server instead, so client/dist won't exist here and this is a no-op.
if (existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: CORS_ORIGIN },
});

const sessionManager = new SessionManager();
sessionManager.startSweeping((id) => {
  console.log(`[sessions] swept idle/expired session ${id}`);
});

io.on('connection', (socket) => {
  registerHostHandlers(io, socket, sessionManager);
  registerPlayerHandlers(io, socket, sessionManager);
});

httpServer.listen(PORT, () => {
  console.log(`Fruit Picker server listening on port ${PORT}`);
  console.log(`LAN address for players: http://${HOST_IP}:${PORT}`);
});
