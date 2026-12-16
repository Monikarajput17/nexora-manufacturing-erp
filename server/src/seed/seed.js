import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function run() {
  await connectDatabase();
  console.log('[seed] Connected to MongoDB — seeding synthetic Nexora Industrial Works data...');
  const summary = await seedDatabase();
  console.log('[seed] Completed successfully:', summary);
  await disconnectDatabase();
  process.exit(0);
}

run().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
