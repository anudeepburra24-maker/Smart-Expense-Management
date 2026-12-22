import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUser } from '../utils/seedData.js';

async function run() {
  await connectDB();
  const demo = await ensureDemoUser();
  console.log('Seed completed successfully.');
  console.log(`Demo User: ${demo.name}`);
  console.log(`Email: ${DEMO_EMAIL}`);
  console.log(`Password: ${DEMO_PASSWORD}`);
  await disconnectDB();
}

run().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
