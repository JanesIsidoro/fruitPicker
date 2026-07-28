import os from 'node:os';

export const PORT = Number(process.env.PORT) || 3001;
export const CLIENT_PORT = Number(process.env.CLIENT_PORT) || 5173;
export const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

function detectLanIp(): string {
  const override = process.env.HOST_IP;
  if (override) return override;

  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    if (/^(docker|veth|br-|lo)/i.test(name)) continue;
    for (const iface of interfaces[name] ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

export const HOST_IP = detectLanIp();
