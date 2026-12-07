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

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 2500,
    });
    dbMode = env.mongoUri.includes('mongodb+srv') ? 'atlas' : 'mongodb';
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name})`);
    return mongoose.connection;
  } catch (primaryErr) {
    if (env.isProd || !env.useMemoryDbFallback) {
      console.error('[DB] Failed to connect to MongoDB:', primaryErr.message);
      throw primaryErr;
    }

    console.warn(
      `[DB] Primary MongoDB (${env.mongoUri}) unreachable. Starting persistent embedded MongoDB...`
    );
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
        `[DB] Connected to local persistent MongoDB (${LOCAL_DB_DIR}). Your data survives restarts.`
      );
      return mongoose.connection;
    } catch (persistErr) {
      console.warn('[DB] Persistent local dir unavailable, falling back to RAM:', persistErr.message);
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'notionbd' },
      });
      await mongoose.connect(memoryServer.getUri());
      dbMode = 'memory-dev';
      console.log('[DB] Connected to in-memory MongoDB (development mode).');
      return mongoose.connection;
    }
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
