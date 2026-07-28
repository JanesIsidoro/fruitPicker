# Fruit Picker 🍉

A real-time multiplayer party game. One shared screen (laptop/TV) hosts a game session and displays a QR code; players join from their phones, pick a nickname, and race to tap the fruit that randomly appears on the board first. The host picks how many rounds to play and how long each round lasts (e.g. 3 rounds of 1 minute); scores carry over across rounds, and whoever picked the most fruit overall wins.

## Stack

- **Server**: Node + Express + Socket.IO (TypeScript), in-memory game state, no database.
- **Client**: React + Vite (TypeScript), socket.io-client, qrcode.react.
- **Shared**: a `shared` workspace package with the socket event contract and types used by both sides.

## Project layout

```
shared/   event names, payload types, game constants (board size, round length, etc.)
server/   Socket.IO game server: session/lobby management, fruit spawn + pick-race resolution, round timer
client/   React app: home / host / join / player screens
```

## Running locally

```bash
npm install
npm run dev:server   # starts the Socket.IO server on :3001
npm run dev:client   # starts the Vite dev server on :5173 (in another terminal)
```

Open `http://localhost:5173` on the host machine and click **Start New Game Session**. Players on the same Wi-Fi scan the QR code (or visit the printed URL) from their phones to join.

The server auto-detects the host machine's LAN IP for the QR code/join URL; override it with `HOST_IP=<ip>` if it picks the wrong network interface. Other useful env vars: `PORT` (server port, default 3001), `CLIENT_PORT` (used to build the join URL, default 5173).

**Note:** players must be on the same Wi-Fi/LAN as the host machine, and that network must not have client (AP) isolation enabled.

## Tests

```bash
npm run test   # runs the server's Vitest suite (fruit pick race resolution, round timer)
```

## Deploying to Render

`render.yaml` deploys the app as a single Render web service: the build compiles `shared`, `server`, and `client`, and the server serves the built client itself (see the static-file block in `server/src/index.ts`) — so there's one public URL, no separate client service, and no CORS setup needed.

In the Render dashboard: **New > Blueprint**, point it at this repo, and it picks up `render.yaml`. Render injects `PORT` automatically (the server already reads `process.env.PORT`), and since everything is served from one origin, the QR code just uses that service's public URL directly — no LAN IP detection involved, unlike local dev. Players can join from anywhere with a network connection, not just the same Wi-Fi as the host.

Note: on Render's free plan, the service spins down after inactivity, so starting a new game session after a period of no traffic will have a cold-start delay of a few seconds.
