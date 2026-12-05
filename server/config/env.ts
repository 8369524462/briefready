import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_MODEL = 'gemini-4-hydrogen';

const ALLOWED_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
  'gemini-4-argon',
  'gemini-4-carbon',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
]);

// Ephemeral fallback key generated once per server process when JWT_SECRET is unset in dev/preview.
const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');
let warnedMissingJwtSecret = false;

export function getServerConfig() {
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';
  const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
  const configuredModel = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const geminiModel = ALLOWED_MODELS.has(configuredModel) ? configuredModel : DEFAULT_MODEL;

  const mongodbUri = (process.env.MONGODB_URI || '').trim();
  const configuredJwtSecret = (process.env.JWT_SECRET || '').trim();

  if (!configuredJwtSecret && !warnedMissingJwtSecret) {
    warnedMissingJwtSecret = true;
    console.warn(
      '[Auth] JWT_SECRET is not set. Using an ephemeral in-memory signing secret for this process. Set JWT_SECRET in .env for persistent sessions across restarts.'
    );
  }

  const jwtSecret = configuredJwtSecret || EPHEMERAL_JWT_SECRET;
  const clientUrl = (process.env.CLIENT_URL || process.env.APP_URL || `http://localhost:${port}`).trim().replace(/\/+$/, '');

  const emailHost = (process.env.EMAIL_HOST || '').trim();
  const emailPort = Number(process.env.EMAIL_PORT) || 587;
  const emailUser = (process.env.EMAIL_USER || '').trim();
  const emailPassword = (process.env.EMAIL_PASSWORD || '').trim();

  return {
    port,
    isProduction,
    geminiApiKey,
    geminiModel,
    mongodbUri,
    jwtSecret,
    clientUrl,
    emailHost,
    emailPort,
    emailUser,
    emailPassword,
  };
}
