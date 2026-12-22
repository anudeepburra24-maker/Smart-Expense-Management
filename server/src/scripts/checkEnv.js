import 'dotenv/config';
import mongoose from 'mongoose';

const checks = [];

function record(status, key, detail) {
  checks.push({ status, key, detail });
}

function checkEnvVars() {
  const env = process.env.NODE_ENV || 'development';
  record(env === 'production' ? 'OK' : 'INFO', 'NODE_ENV', env);

  const port = process.env.PORT || '5000';
  record(/^\d+$/.test(port) ? 'OK' : 'FAIL', 'PORT', port);

  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    record('FAIL', 'MONGODB_URI', 'Not set');
  } else if (uri.includes('<username>') || uri.includes('<password>')) {
    record('FAIL', 'MONGODB_URI', 'Contains template placeholder (<username>/<password>)');
  } else if (uri.startsWith('mongodb+srv://')) {
    record('OK', 'MONGODB_URI', 'MongoDB Atlas SRV URI configured [secret hidden]');
  } else if (uri.includes('127.0.0.1') || uri.includes('localhost')) {
    record(env === 'production' ? 'FAIL' : 'WARN', 'MONGODB_URI', 'Points to localhost (not MongoDB Atlas)');
  } else {
    record('OK', 'MONGODB_URI', 'External MongoDB URI configured [secret hidden]');
  }

  const fallback = String(process.env.USE_IN_MEMORY_DB_FALLBACK).toLowerCase() === 'true';
  record(fallback ? 'WARN' : 'OK', 'USE_IN_MEMORY_DB_FALLBACK', fallback ? 'true (disable for production)' : 'false');

  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret.includes('replace_with_')) {
    record('FAIL', 'JWT_SECRET', 'Missing or using example placeholder');
  } else if (secret.length < 32) {
    record('WARN', 'JWT_SECRET', `Length ${secret.length} (recommend 32+ characters)`);
  } else {
    record('OK', 'JWT_SECRET', `Configured securely [hidden, ${secret.length} chars]`);
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  record('OK', 'JWT_EXPIRES_IN', expiresIn);

  const clientUrl = (process.env.CLIENT_URL || '').trim();
  if (!clientUrl) {
    record('WARN', 'CLIENT_URL', 'Not set (defaults to http://localhost:5173)');
  } else if (env === 'production' && clientUrl.includes('localhost')) {
    record('WARN', 'CLIENT_URL', `${clientUrl} (should be your deployed HTTPS frontend URL)`);
  } else {
    record('OK', 'CLIENT_URL', clientUrl);
  }

  const devReset = String(process.env.ALLOW_DEV_RESET_PREVIEW).toLowerCase() === 'true';
  record(env === 'production' && devReset ? 'WARN' : 'OK', 'ALLOW_DEV_RESET_PREVIEW', String(devReset));
}

async function checkMongoConnection() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri || uri.includes('<username>') || uri.includes('<password>')) {
    record('FAIL', 'DB_CONNECT', 'Skipped — set a valid MONGODB_URI first');
    return;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    await mongoose.connection.db.admin().ping();
    const dbName = mongoose.connection.name;
    const collections = await mongoose.connection.db.listCollections().toArray();
    const colNames = collections.map((c) => c.name);
    const demoExists = await mongoose.connection.db
      .collection('users')
      .findOne({ email: 'demo@fintrack.app' }, { projection: { _id: 1, currency: 1 } });

    record('OK', 'DB_CONNECT', `Connected & ping succeeded (db: ${dbName})`);
    record('INFO', 'DB_COLLECTIONS', colNames.length ? colNames.join(', ') : '(empty — run npm run seed)');
    record(
      demoExists ? 'OK' : 'WARN',
      'DEMO_ACCOUNT',
      demoExists
        ? `Present (currency: ${demoExists.currency || 'unknown'})`
        : 'Not seeded yet (run npm run seed)'
    );
  } catch (err) {
    record('FAIL', 'DB_CONNECT', err.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

async function main() {
  console.log('\n=== FinTrack Production Readiness Check ===\n');
  checkEnvVars();
  await checkMongoConnection();

  for (const c of checks) {
    console.log(`[${c.status.padEnd(4)}] ${c.key.padEnd(26)} ${c.detail}`);
  }

  const hasFailures = checks.some((c) => c.status === 'FAIL');
  console.log(
    hasFailures
      ? '\nResult: Action required before production deployment.\n'
      : '\nResult: Environment and database look ready for deployment!\n'
  );
  process.exit(hasFailures ? 1 : 0);
}

main();
