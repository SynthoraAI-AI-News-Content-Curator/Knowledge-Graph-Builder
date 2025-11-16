/**
 * Prometheus Metrics Configuration
 */

import { register, Counter, Histogram, Gauge } from 'prom-client';
import express from 'express';
import { config } from '../config';
import { logger } from './logger';

// Register default metrics
register.setDefaultLabels({
  app: 'knowledge-graph-builder',
  environment: config.nodeEnv,
});

// Custom metrics
export const metrics = {
  // Articles processed
  articlesProcessed: new Counter({
    name: 'kg_articles_processed_total',
    help: 'Total number of articles processed',
    labelNames: ['status'],
  }),

  // Entities extracted
  entitiesExtracted: new Counter({
    name: 'kg_entities_extracted_total',
    help: 'Total number of entities extracted',
    labelNames: ['type'],
  }),

  // Relationships created
  relationshipsCreated: new Counter({
    name: 'kg_relationships_created_total',
    help: 'Total number of relationships created',
    labelNames: ['type'],
  }),

  // Graph query duration
  graphQueryDuration: new Histogram({
    name: 'kg_graph_query_duration_seconds',
    help: 'Duration of graph queries in seconds',
    labelNames: ['operation', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  }),

  // ML inference duration
  mlInferenceDuration: new Histogram({
    name: 'kg_ml_inference_duration_seconds',
    help: 'Duration of ML model inference in seconds',
    labelNames: ['model', 'status'],
    buckets: [0.1, 0.25, 0.5, 1, 2, 5, 10],
  }),

  // API request duration
  apiRequestDuration: new Histogram({
    name: 'kg_api_request_duration_seconds',
    help: 'Duration of API requests in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  }),

  // Active graph nodes
  activeGraphNodes: new Gauge({
    name: 'kg_active_graph_nodes',
    help: 'Current number of nodes in the graph',
    labelNames: ['type'],
  }),

  // Active graph relationships
  activeGraphRelationships: new Gauge({
    name: 'kg_active_graph_relationships',
    help: 'Current number of relationships in the graph',
    labelNames: ['type'],
  }),

  // Queue size
  queueSize: new Gauge({
    name: 'kg_queue_size',
    help: 'Current size of the processing queue',
    labelNames: ['queue'],
  }),

  // Cache hit rate
  cacheHits: new Counter({
    name: 'kg_cache_hits_total',
    help: 'Total number of cache hits',
    labelNames: ['cache'],
  }),

  cacheMisses: new Counter({
    name: 'kg_cache_misses_total',
    help: 'Total number of cache misses',
    labelNames: ['cache'],
  }),

  // Errors
  errors: new Counter({
    name: 'kg_errors_total',
    help: 'Total number of errors',
    labelNames: ['type', 'operation'],
  }),
};

/**
 * Start metrics server
 */
export async function startMetricsServer(): Promise<void> {
  const app = express();

  app.get(config.monitoring.metricsPath, async (req, res) => {
    try {
      res.set('Content-Type', register.contentType);
      const metricsData = await register.metrics();
      res.send(metricsData);
    } catch (error) {
      logger.error('Error generating metrics:', error);
      res.status(500).send('Error generating metrics');
    }
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  app.listen(config.monitoring.prometheusPort, () => {
    logger.info(`Metrics server listening on port ${config.monitoring.prometheusPort}`);
  });
}

/**
 * Helper to time async operations
 */
export async function timeOperation<T>(
  histogram: Histogram<string>,
  labels: Record<string, string>,
  operation: () => Promise<T>
): Promise<T> {
  const end = histogram.startTimer(labels);
  try {
    const result = await operation();
    end({ status: 'success' });
    return result;
  } catch (error) {
    end({ status: 'error' });
    throw error;
  }
}

export default metrics;
