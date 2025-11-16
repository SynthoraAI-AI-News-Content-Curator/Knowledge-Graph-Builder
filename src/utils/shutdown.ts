/**
 * Graceful Shutdown Handler
 */

import { Server } from 'http';
import { logger } from './logger';
import { closeDatabases } from './database';

let isShuttingDown = false;

export async function gracefulShutdown(server: Server): Promise<void> {
  if (isShuttingDown) {
    logger.warn('Shutdown already in progress...');
    return;
  }

  isShuttingDown = true;
  logger.info('🛑 Received shutdown signal, starting graceful shutdown...');

  // Stop accepting new connections
  server.close(async (err) => {
    if (err) {
      logger.error('Error during server shutdown:', err);
      process.exit(1);
    }

    try {
      // Close database connections
      logger.info('Closing database connections...');
      await closeDatabases();

      logger.info('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force shutdown after timeout
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000); // 30 seconds
}

export default gracefulShutdown;
