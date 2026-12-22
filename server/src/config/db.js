import mongoose from 'mongoose';

let memoryServerInstance = null;

export async function connectDB() {
  const isProd = process.env.NODE_ENV === 'production';
  const configuredUri = (process.env.MONGODB_URI || '').trim();

  if (isProd && !configuredUri) {
    throw new Error('MONGODB_URI environment variable is required in production.');
  }

  if (isProd && (configuredUri.includes('127.0.0.1') || configuredUri.includes('localhost'))) {
    throw new Error('MONGODB_URI points to localhost in production. Configure a MongoDB Atlas connection string.');
  }

  const uri = configuredUri || 'mongodb://127.0.0.1:27017/fintrack';
  const allowFallback =
    !isProd &&
    String(process.env.USE_IN_MEMORY_DB_FALLBACK).toLowerCase() === 'true';

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: allowFallback ? 2500 : 10000,
    });
    console.log(`[DB] Connected to MongoDB (db: ${mongoose.connection.name})`);
    return { mode: 'external', dbName: mongoose.connection.name };
  } catch (err) {
    if (!allowFallback) {
      console.error('[DB] Failed to connect to MongoDB:', err.message);
      throw err;
    }

    console.warn(
      `[DB] Could not reach MONGODB_URI (${err.message}). Starting in-memory MongoDB for local development...`
    );
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 60000,
      },
    });
    const memUri = memoryServerInstance.getUri('fintrack');
    await mongoose.connect(memUri);
    console.log('[DB] Connected to in-memory MongoDB instance (data resets on restart).');
    return { mode: 'memory', uri: memUri };
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
