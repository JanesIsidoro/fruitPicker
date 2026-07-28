import { QRCodeSVG } from 'qrcode.react';

const CLIENT_PORT = import.meta.env.VITE_CLIENT_PORT ?? '5173';

interface QrJoinPanelProps {
  sessionId: string;
  hostIp?: string;
}

export function QrJoinPanel({ sessionId, hostIp }: QrJoinPanelProps) {
  // In production the client is served from one public URL reachable from anywhere, so
  // that origin is always the right join address. In dev, players' phones must reach the
  // host machine over LAN instead, which needs the server-detected LAN IP + Vite's port.
  if (!import.meta.env.DEV) {
    const joinUrl = `${window.location.origin}/join/${sessionId}`;
    return (
      <div className="qr-panel">
        <QRCodeSVG value={joinUrl} size={220} />
        <p className="qr-panel-code">
          Join code: <strong>{sessionId}</strong>
        </p>
        <p className="qr-panel-url">{joinUrl}</p>
      </div>
    );
  }

  if (!hostIp) {
    return <div className="qr-panel qr-panel--loading">Detecting network address…</div>;
  }

  const joinUrl = `http://${hostIp}:${CLIENT_PORT}/join/${sessionId}`;

  return (
    <div className="qr-panel">
      <QRCodeSVG value={joinUrl} size={220} />
      <p className="qr-panel-code">
        Join code: <strong>{sessionId}</strong>
      </p>
      <p className="qr-panel-url">{joinUrl}</p>
    </div>
  );
}
