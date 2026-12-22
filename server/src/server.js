import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { ensureDemoUser } from './utils/seedData.js';

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

function validateProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return;
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32 || secret.includes('replace_with_')) {
    throw new Error('JWT_SECRET must be set to a strong random string (at least 32 characters) in production.');
  }
  if (!process.env.CLIENT_URL) {
    console.warn('[WARN] CLIENT_URL is not set; CORS will default to http://localhost:5173.');
  }
  if (String(process.env.ALLOW_DEV_RESET_PREVIEW).toLowerCase() === 'true') {
    console.warn('[WARN] ALLOW_DEV_RESET_PREVIEW is ignored in production.');
  }
}

async function start() {
  validateProductionConfig();
  const { mode } = await connectDB();

  // Seed demo user when running on ephemeral in-memory dev DB so first load works seamlessly
  if (mode === 'memory') {
    await ensureDemoUser();
    console.log('[SEED] Demo account ready: demo@fintrack.app / Password123');
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`[API] FinTrack server running on http://${HOST}:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  const shutdown = async () => {
    console.log('\n[API] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[FATAL] Failed to start server:', err);
  process.exit(1);
});
