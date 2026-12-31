import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { createApp } from './app';

async function start() {
  try {
    await connectDatabase();
    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`Smart Waste API listening on ${env.apiUrl} (port ${env.port})`);
    });

    const shutdown = async () => {
      server.close();
      await disconnectDatabase();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start Smart Waste API:', error);
    process.exit(1);
  }
}

void start();
