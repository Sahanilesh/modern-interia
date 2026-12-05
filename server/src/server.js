import { assertServerConfig, config } from './config/env.js';
import { connectDB, disconnectDB, redactMongoUri } from './config/db.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function start() {
  try {
    assertServerConfig();
  } catch (err) {
    logger.error(err.message);
    process.exit(1);
  }

  try {
    await connectDB(config.mongodbUri);
  } catch (err) {
    logger.error(`Could not connect to MongoDB at ${redactMongoUri(config.mongodbUri)}`);
    logger.error(`Reason: ${err.message}`);
    logger.error('Check MONGODB_URI, your Atlas username/password, and Atlas Network Access (IP allow-list).');
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info(`Modern Interia API listening on http://localhost:${config.port} (${config.nodeEnv})`);
  });

  server.on('error', async (err) => {
    logger.error(
      err.code === 'EADDRINUSE' ? `Port ${config.port} is already in use.` : `Server error: ${err.message}`,
    );
    await disconnectDB();
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully...`);

    // Force-exit if open connections refuse to close in time.
    const forceExit = setTimeout(() => {
      logger.error('Graceful shutdown timed out, forcing exit.');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    server.close(async (err) => {
      if (err) logger.error(`Error closing HTTP server: ${err.message}`);
      await disconnectDB();
      logger.info('Shutdown complete.');
      process.exit(err ? 1 : 0);
    });
    server.closeIdleConnections();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error(`Unhandled promise rejection: ${reason instanceof Error ? reason.stack : reason}`);
    shutdown('unhandledRejection');
  });
}

start();
