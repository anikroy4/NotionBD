import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_DIR = path.resolve(__dirname, '../../.local-mongodb');

let memoryServer = null;
let dbMode = 'disconnected';

export function getDbStatus() {
  return {
    mode: dbMode,
    readyState: mongoose.connection.readyState,
    name: mongoose.connection.name || null,
  };
}

export async function connectDB() {
  mongoose.set('strictQuery', true);

  const primaryUri = env.mongoUri || 'mongodb://127.0.0.1:27017/notionbd';

  if (env.mongoUri || !env.isProd) {
    try {
      await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: env.mongoUri ? 6000 : 2500,
      });
      dbMode = primaryUri.includes('mongodb+srv') ? 'atlas' : 'mongodb';
      console.log(`[DB] Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name})`);
      return mongoose.connection;
    } catch (primaryErr) {
      if (!env.useMemoryDbFallback) {
        console.error('[DB] Failed to connect to MongoDB:', primaryErr.message);
        throw primaryErr;
      }
      console.warn(
        `[DB] Primary MongoDB (${primaryUri}) unreachable (${primaryErr.message}). Falling back to embedded MongoDB...`
      );
    }
  } else if (!env.useMemoryDbFallback) {
    throw new Error('MONGO_URI is required when USE_MEMORY_DB=false in production');
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');

  try {
    fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'notionbd',
        dbPath: LOCAL_DB_DIR,
        storageEngine: 'wiredTiger',
      },
    });
    await mongoose.connect(memoryServer.getUri());
    dbMode = 'local-persistent';
    console.log(
      `[DB] Connected to local persistent MongoDB (${LOCAL_DB_DIR}). Set MONGO_URI for cloud Atlas storage.`
    );
    return mongoose.connection;
  } catch (persistErr) {
    console.warn('[DB] Persistent local dir unavailable, falling back to RAM:', persistErr.message);
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'notionbd' },
    });
    await mongoose.connect(memoryServer.getUri());
    dbMode = 'memory-dev';
    console.log('[DB] Connected to in-memory MongoDB.');
    return mongoose.connection;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  dbMode = 'disconnected';
}
