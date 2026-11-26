import mongoose from 'mongoose';
import { mkdir } from 'node:fs/promises';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

mongoose.set('strictQuery', true);

async function connectWithFallback() {
  if (env.EMBEDDED_DB && process.env.EMBEDDED_DB === 'true') return startEmbedded();

  try {
    await mongoose.connect(env.MONGO_URI, {
      // Indexes are declared only in the schemas, so a hosted database is unusable
      // until ensureIndexes runs — search needs the text index, idempotency the
      // unique compound index. Mongoose skips indexes that already exist.
      autoIndex: true,
      serverSelectionTimeoutMS: 4000,
    });
    logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return;
  } catch (err) {
    if (env.EMBEDDED_DB === false) throw err;
    logger.warn(`Could not reach MongoDB at ${env.MONGO_URI} (${err.message}). Falling back to embedded MongoDB...`);
  }

  return startEmbedded();
}

async function startEmbedded() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const path = await import('node:path');
  const dbPath = path.resolve(process.cwd(), '.data/mongo');
  await mkdir(dbPath, { recursive: true });
  const mongod = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger' },
    binary: { version: '7.0.14' },
  });
  await mongoose.connect(mongod.getUri('bookit'), { autoIndex: true });
  logger.info(`Embedded MongoDB started at ${mongod.getUri('bookit')} (dbPath: ${dbPath})`);
  global.__MONGOD = mongod;
}

export async function connectDB() {
  mongoose.connection.on('error', (err) => logger.error({ err }, 'MongoDB connection error'));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  await connectWithFallback();
}

export async function disconnectDB() {
  // MongoMemoryServer force-stops mongod on Windows, so flush pending writes first.
  if (global.__MONGOD && mongoose.connection.readyState === 1) {
    await mongoose.connection.getClient().db('admin').command({ fsync: 1 });
  }
  await mongoose.disconnect();
  if (global.__MONGOD) await global.__MONGOD.stop();
}
