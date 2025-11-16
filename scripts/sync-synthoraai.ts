#!/usr/bin/env ts-node
/**
 * SynthoraAI Sync Script
 * Manually trigger sync from SynthoraAI
 */

import { connectDatabases, closeDatabases } from '../src/utils/database';
import { ArticleProcessor } from '../src/services/ingestion/processor';
import { logger } from '../src/utils/logger';

async function syncFromSynthoraAI() {
  logger.info('Starting manual sync from SynthoraAI...');

  try {
    // Connect to databases
    await connectDatabases();

    // Initialize processor
    const processor = new ArticleProcessor();

    // Sync articles
    await processor.syncFromSynthoraAI();

    // Get queue stats
    const stats = await processor.getQueueStats();
    logger.info('Queue statistics:', stats);

    logger.info('✅ Sync completed successfully');
  } catch (error) {
    logger.error('Sync failed:', error);
    process.exit(1);
  } finally {
    await closeDatabases();
  }
}

syncFromSynthoraAI();
