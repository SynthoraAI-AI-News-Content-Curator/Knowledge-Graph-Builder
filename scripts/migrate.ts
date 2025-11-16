#!/usr/bin/env ts-node
/**
 * Database Migration Script
 * Creates necessary indexes and constraints in Neo4j
 */

import { connectNeo4j, closeNeo4j } from '../src/utils/database';
import { GraphService } from '../src/services/graph/graph-service';
import { logger } from '../src/utils/logger';

async function runMigrations() {
  logger.info('Starting database migrations...');

  try {
    // Connect to Neo4j
    await connectNeo4j();

    const graphService = new GraphService();

    // Create indexes
    await graphService.createIndexes();

    logger.info('✅ Migrations completed successfully');
  } catch (error) {
    logger.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await closeNeo4j();
  }
}

runMigrations();
