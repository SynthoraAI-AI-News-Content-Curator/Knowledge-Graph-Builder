/**
 * Application Configuration
 */

import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Configuration schema for validation
const configSchema = z.object({
  // Server
  nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
  port: z.number().default(4000),
  host: z.string().default('0.0.0.0'),
  apiVersion: z.string().default('v1'),

  // Neo4j
  neo4j: z.object({
    uri: z.string(),
    user: z.string(),
    password: z.string(),
    database: z.string().default('synthoraai'),
    maxConnectionPoolSize: z.number().default(50),
    connectionTimeout: z.number().default(30000),
  }),

  // MongoDB
  mongodb: z.object({
    uri: z.string(),
    database: z.string().default('kg-builder'),
    maxPoolSize: z.number().default(10),
    minPoolSize: z.number().default(2),
  }),

  // Redis
  redis: z.object({
    host: z.string().default('localhost'),
    port: z.number().default(6379),
    password: z.string().optional(),
    db: z.number().default(0),
    tls: z.boolean().default(false),
  }),

  // SynthoraAI
  synthoraai: z.object({
    apiUrl: z.string(),
    apiKey: z.string(),
    webhookSecret: z.string().optional(),
    pollInterval: z.number().default(3600000), // 1 hour
  }),

  // AI/ML
  ai: z.object({
    huggingfaceApiKey: z.string().optional(),
    openaiApiKey: z.string().optional(),
    googleAiApiKey: z.string().optional(),
    anthropicApiKey: z.string().optional(),
  }),

  // ML Models
  models: z.object({
    entityModelPath: z.string().default('./ml-models/entity-extraction/model'),
    relationModelPath: z.string().default('./ml-models/relationship-detection/model'),
    useGpu: z.boolean().default(false),
    batchSize: z.number().default(32),
    entityConfidenceThreshold: z.number().default(0.7),
    relationConfidenceThreshold: z.number().default(0.6),
  }),

  // Queue
  queue: z.object({
    concurrency: z.number().default(5),
    retryAttempts: z.number().default(3),
    retryDelay: z.number().default(5000),
    maxJobs: z.number().default(1000),
  }),

  // Security
  security: z.object({
    jwtSecret: z.string(),
    jwtExpiresIn: z.string().default('7d'),
    apiRateLimitWindow: z.number().default(900000), // 15 minutes
    apiRateLimitMax: z.number().default(100),
  }),

  // Logging
  logging: z.object({
    level: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
    dir: z.string().default('./logs'),
    maxFiles: z.number().default(10),
    maxSize: z.string().default('10m'),
  }),

  // Monitoring
  monitoring: z.object({
    enableMetrics: z.boolean().default(true),
    prometheusPort: z.number().default(9090),
    metricsPath: z.string().default('/metrics'),
  }),

  // Features
  features: z.object({
    enableGraphQL: z.boolean().default(true),
    enableWebSocket: z.boolean().default(true),
    enableCaching: z.boolean().default(true),
    enableMlInference: z.boolean().default(true),
    enableAutoSync: z.boolean().default(true),
  }),

  // Performance
  performance: z.object({
    cacheTtl: z.number().default(3600),
    maxEntitiesPerArticle: z.number().default(100),
    maxRelationshipsPerArticle: z.number().default(200),
    graphQueryTimeout: z.number().default(30000),
  }),

  // CORS
  corsOrigin: z.union([z.string(), z.array(z.string())]).default('*'),
});

// Parse and validate configuration
const rawConfig = {
  nodeEnv: process.env.NODE_ENV as 'development' | 'production' | 'test',
  port: parseInt(process.env.PORT || '4000', 10),
  host: process.env.HOST || '0.0.0.0',
  apiVersion: process.env.API_VERSION || 'v1',

  neo4j: {
    uri: process.env.NEO4J_URI || 'bolt://localhost:7687',
    user: process.env.NEO4J_USER || 'neo4j',
    password: process.env.NEO4J_PASSWORD || '',
    database: process.env.NEO4J_DATABASE || 'synthoraai',
    maxConnectionPoolSize: parseInt(process.env.NEO4J_MAX_CONNECTION_POOL_SIZE || '50', 10),
    connectionTimeout: parseInt(process.env.NEO4J_CONNECTION_TIMEOUT || '30000', 10),
  },

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/kg-builder',
    database: process.env.MONGODB_DB || 'kg-builder',
    maxPoolSize: parseInt(process.env.MONGODB_MAX_POOL_SIZE || '10', 10),
    minPoolSize: parseInt(process.env.MONGODB_MIN_POOL_SIZE || '2', 10),
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
    tls: process.env.REDIS_TLS === 'true',
  },

  synthoraai: {
    apiUrl: process.env.SYNTHORAAI_API_URL || '',
    apiKey: process.env.SYNTHORAAI_API_KEY || '',
    webhookSecret: process.env.SYNTHORAAI_WEBHOOK_SECRET,
    pollInterval: parseInt(process.env.SYNTHORAAI_POLL_INTERVAL || '3600000', 10),
  },

  ai: {
    huggingfaceApiKey: process.env.HUGGINGFACE_API_KEY,
    openaiApiKey: process.env.OPENAI_API_KEY,
    googleAiApiKey: process.env.GOOGLE_AI_API_KEY,
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  },

  models: {
    entityModelPath: process.env.ENTITY_MODEL_PATH || './ml-models/entity-extraction/model',
    relationModelPath: process.env.RELATION_MODEL_PATH || './ml-models/relationship-detection/model',
    useGpu: process.env.USE_GPU === 'true',
    batchSize: parseInt(process.env.MODEL_BATCH_SIZE || '32', 10),
    entityConfidenceThreshold: parseFloat(process.env.ENTITY_CONFIDENCE_THRESHOLD || '0.7'),
    relationConfidenceThreshold: parseFloat(process.env.RELATION_CONFIDENCE_THRESHOLD || '0.6'),
  },

  queue: {
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY || '5', 10),
    retryAttempts: parseInt(process.env.QUEUE_RETRY_ATTEMPTS || '3', 10),
    retryDelay: parseInt(process.env.QUEUE_RETRY_DELAY || '5000', 10),
    maxJobs: parseInt(process.env.QUEUE_MAX_JOBS || '1000', 10),
  },

  security: {
    jwtSecret: process.env.JWT_SECRET || 'change-this-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    apiRateLimitWindow: parseInt(process.env.API_RATE_LIMIT_WINDOW || '900000', 10),
    apiRateLimitMax: parseInt(process.env.API_RATE_LIMIT_MAX || '100', 10),
  },

  logging: {
    level: (process.env.LOG_LEVEL as 'error' | 'warn' | 'info' | 'debug') || 'info',
    dir: process.env.LOG_DIR || './logs',
    maxFiles: parseInt(process.env.LOG_MAX_FILES || '10', 10),
    maxSize: process.env.LOG_MAX_SIZE || '10m',
  },

  monitoring: {
    enableMetrics: process.env.ENABLE_METRICS !== 'false',
    prometheusPort: parseInt(process.env.PROMETHEUS_PORT || '9090', 10),
    metricsPath: process.env.METRICS_PATH || '/metrics',
  },

  features: {
    enableGraphQL: process.env.ENABLE_GRAPHQL !== 'false',
    enableWebSocket: process.env.ENABLE_WEBSOCKET !== 'false',
    enableCaching: process.env.ENABLE_CACHING !== 'false',
    enableMlInference: process.env.ENABLE_ML_INFERENCE !== 'false',
    enableAutoSync: process.env.ENABLE_AUTO_SYNC !== 'false',
  },

  performance: {
    cacheTtl: parseInt(process.env.CACHE_TTL || '3600', 10),
    maxEntitiesPerArticle: parseInt(process.env.MAX_ENTITIES_PER_ARTICLE || '100', 10),
    maxRelationshipsPerArticle: parseInt(process.env.MAX_RELATIONSHIPS_PER_ARTICLE || '200', 10),
    graphQueryTimeout: parseInt(process.env.GRAPH_QUERY_TIMEOUT || '30000', 10),
  },

  corsOrigin: process.env.CORS_ORIGIN?.split(',') || '*',
};

// Validate configuration
export const config = configSchema.parse(rawConfig);

// Export individual configs for convenience
export const {
  nodeEnv,
  port,
  host,
  apiVersion,
  neo4j,
  mongodb,
  redis,
  synthoraai,
  ai,
  models,
  queue,
  security,
  logging,
  monitoring,
  features,
  performance,
  corsOrigin,
} = config;

// Export feature flags
export const {
  enableGraphQL,
  enableWebSocket,
  enableCaching,
  enableMlInference,
  enableAutoSync,
} = features;

export const { enableMetrics, prometheusPort, metricsPath } = monitoring;

export type Config = z.infer<typeof configSchema>;
