import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { ensureDemoAccount } from './services/seedWorkspace.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();
  if (!env.isProd) {
    await ensureDemoAccount().catch((err) =>
      console.warn('[Seed] Skipped demo seed:', err.message)
    );
  }

  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`[API] NotionBD backend listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[API] Received ${signal}. Closing server gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[API] Fatal startup error:', err);
  process.exit(1);
});
