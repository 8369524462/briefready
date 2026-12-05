import { Router } from 'express';
import { getDatabaseMode } from '../config/database.ts';
import { getServerConfig } from '../config/env.ts';
import { isEmailConfigured } from '../services/emailService.ts';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  const config = getServerConfig();
  res.json({
    status: 'ok',
    service: 'BriefReady API',
    timestamp: new Date().toISOString(),
    aiConfigured: Boolean(config.geminiApiKey),
    emailConfigured: isEmailConfigured(),
    databaseMode: getDatabaseMode(),
    model: config.geminiModel,
  });
});
