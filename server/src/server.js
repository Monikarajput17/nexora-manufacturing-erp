import http from 'node:http';
import app from './app.js';
import { config } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { seedDatabase } from './seed/seedData.js';

let memoryServer = null;

async function startServer() {
  if (config.useEphemeralDb && !config.isProd) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
    });
    const uri = memoryServer.getUri();
    await connectDatabase(uri);
    await seedDatabase();
    console.log('[server] Ephemeral in-memory MongoDB started & seeded for local demo');
  } else {
    await connectDatabase(config.mongoUri);
    console.log('[server] Connected to MongoDB');
  }

  const server = http.createServer(app);
  server.listen(config.port, () => {
    console.log(`[server] Nexora Manufacturing ERP Demo API listening on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    console.log('[server] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDatabase();
      if (memoryServer) await memoryServer.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[server] Startup failed:', err);
  process.exit(1);
});
