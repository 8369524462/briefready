import mongoose from 'mongoose';
import { getServerConfig } from './env.ts';
import { ApiError } from '../middleware/errorHandler.ts';

let connectPromise: Promise<typeof mongoose> | null = null;
let memoryServer: { getUri: () => string; stop: () => Promise<unknown> } | null = null;
let databaseMode: 'atlas' | 'local-dev' | 'disconnected' = 'disconnected';
let warnedDevMemoryDb = false;

export function getDatabaseMode(): 'atlas' | 'local-dev' | 'disconnected' {
  if (mongoose.connection.readyState !== 1) {
    return 'disconnected';
  }
  return databaseMode;
}

export async function ensureDatabaseConnected(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    const config = getServerConfig();
    let uri = config.mongodbUri;

    if (uri) {
      databaseMode = 'atlas';
    } else if (!config.isProduction && process.env.DISABLE_DEV_MEM_MONGO !== 'true') {
      if (!warnedDevMemoryDb) {
        warnedDevMemoryDb = true;
        console.warn(
          '[Database] MONGODB_URI is not set. Starting a local development MongoDB instance. Configure MONGODB_URI in .env or Secrets for persistent MongoDB Atlas storage.'
        );
      }
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mem = await MongoMemoryServer.create();
      memoryServer = mem;
      uri = mem.getUri();
      databaseMode = 'local-dev';
    } else {
      throw new ApiError(
        503,
        'DATABASE_NOT_CONFIGURED',
        'Database connection is not configured. Please set MONGODB_URI in the server environment.'
      );
    }

    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10_000,
      });
      return mongoose;
    } catch (err) {
      databaseMode = 'disconnected';
      console.error('[Database] MongoDB connection failed:', err instanceof Error ? err.message : err);
      throw new ApiError(
        503,
        'DATABASE_UNAVAILABLE',
        'Unable to connect to MongoDB. Please verify MONGODB_URI and network access.'
      );
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

export async function disconnectDatabase(): Promise<void> {
  connectPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  databaseMode = 'disconnected';
}
