import { Router } from 'express';
import { HOST_IP, PORT } from '../config.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', hostIp: HOST_IP, port: PORT });
});
