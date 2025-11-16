/**
 * Database Connection Management
 */

import neo4j, { Driver } from 'neo4j-driver';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import { config } from '../config';
import { logger } from './logger';

// Neo4j driver instance
let neo4jDriver: Driver | null = null;

// Redis client instance
let redisClient: Redis | null = null;

/**
 * Connect to Neo4j graph database
 */
export async function connectNeo4j(): Promise<Driver> {
  try {
    logger.info('Connecting to Neo4j...');

    const driver = neo4j.driver(
      config.neo4j.uri,
      neo4j.auth.basic(config.neo4j.user, config.neo4j.password),
      {
        maxConnectionPoolSize: config.neo4j.maxConnectionPoolSize,
        connectionTimeout: config.neo4j.connectionTimeout,
      }
    );

    // Verify connectivity
    await driver.verifyConnectivity();

    neo4jDriver = driver;
    logger.info('✓ Connected to Neo4j successfully');

    return driver;
  } catch (error) {
    logger.error('Failed to connect to Neo4j:', error);
    throw error;
  }
}

/**
 * Get Neo4j driver instance
 */
export function getNeo4jDriver(): Driver {
  if (!neo4jDriver) {
    throw new Error('Neo4j driver not initialized. Call connectNeo4j() first.');
  }
  return neo4jDriver;
}

/**
 * Close Neo4j connection
 */
export async function closeNeo4j(): Promise<void> {
  if (neo4jDriver) {
    await neo4jDriver.close();
    neo4jDriver = null;
    logger.info('Neo4j connection closed');
  }
}

/**
 * Connect to MongoDB
 */
export async function connectMongoDB(): Promise<typeof mongoose> {
  try {
    logger.info('Connecting to MongoDB...');

    await mongoose.connect(config.mongodb.uri, {
      maxPoolSize: config.mongodb.maxPoolSize,
      minPoolSize: config.mongodb.minPoolSize,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    logger.info('✓ Connected to MongoDB successfully');

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    return mongoose;
  } catch (error) {
    logger.error('Failed to connect to MongoDB:', error);
    throw error;
  }
}

/**
 * Close MongoDB connection
 */
export async function closeMongoDB(): Promise<void> {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}

/**
 * Connect to Redis
 */
export function connectRedis(): Redis {
  try {
    logger.info('Connecting to Redis...');

    const client = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    client.on('connect', () => {
      logger.info('✓ Connected to Redis successfully');
    });

    client.on('error', (err) => {
      logger.error('Redis connection error:', err);
    });

    client.on('close', () => {
      logger.warn('Redis connection closed');
    });

    redisClient = client;
    return client;
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    throw error;
  }
}

/**
 * Get Redis client instance
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis() first.');
  }
  return redisClient;
}

/**
 * Close Redis connection
 */
export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis connection closed');
  }
}

/**
 * Connect to all databases
 */
export async function connectDatabases(): Promise<void> {
  await Promise.all([connectNeo4j(), connectMongoDB(), Promise.resolve(connectRedis())]);
}

/**
 * Close all database connections
 */
export async function closeDatabases(): Promise<void> {
  await Promise.all([closeNeo4j(), closeMongoDB(), closeRedis()]);
}

export default {
  connectNeo4j,
  getNeo4jDriver,
  closeNeo4j,
  connectMongoDB,
  closeMongoDB,
  connectRedis,
  getRedisClient,
  closeRedis,
  connectDatabases,
  closeDatabases,
};
