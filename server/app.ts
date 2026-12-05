import cookieParser from 'cookie-parser';
import express from 'express';
import { csrfProtection } from './middleware/csrf.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { analyzeRouter } from './routes/analyzeRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { healthRouter } from './routes/healthRoutes.ts';
import { projectRouter } from './routes/projectRoutes.ts';
import { settingsRouter } from './routes/settingsRoutes.ts';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(cookieParser());
  app.use(express.json({ limit: '512kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', csrfProtection);
  app.use('/api', healthRouter);
  app.use('/api', authRouter);
  app.use('/api', projectRouter);
  app.use('/api', settingsRouter);
  app.use('/api', analyzeRouter);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'The requested API endpoint does not exist.',
    });
  });

  app.use(errorHandler);
  return app;
}
