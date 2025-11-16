/**
 * Knowledge Graph Builder - Main Application Entry Point
 * Part of the SynthoraAI ecosystem
 */

import express, { Application } from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import { logger } from './utils/logger';
import { connectDatabases } from './utils/database';
import { setupMiddleware } from './utils/middleware';
import { registerRoutes } from './api/rest/routes';
import { startGraphQLServer } from './api/graphql/server';
import { setupWebSocket } from './api/websocket/handler';
import { startMetricsServer } from './utils/metrics';
import { ArticleProcessor } from './services/ingestion/processor';
import { gracefulShutdown } from './utils/shutdown';

class KnowledgeGraphBuilder {
  private app: Application;
  private httpServer: ReturnType<typeof createServer>;
  private io: SocketIOServer;
  private articleProcessor: ArticleProcessor;

  constructor() {
    this.app = express();
    this.httpServer = createServer(this.app);
    this.io = new SocketIOServer(this.httpServer, {
      cors: {
        origin: config.corsOrigin,
        credentials: true,
      },
    });
    this.articleProcessor = new ArticleProcessor();
  }

  private async initializeMiddleware(): Promise<void> {
    logger.info('Initializing middleware...');

    // Security
    this.app.use(helmet());
    this.app.use(
      cors({
        origin: config.corsOrigin,
        credentials: true,
      })
    );

    // Setup custom middleware
    await setupMiddleware(this.app);

    logger.info('Middleware initialized successfully');
  }

  private async initializeDatabases(): Promise<void> {
    logger.info('Connecting to databases...');
    await connectDatabases();
    logger.info('Database connections established');
  }

  private async initializeRoutes(): Promise<void> {
    logger.info('Registering routes...');

    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: config.apiVersion,
        uptime: process.uptime(),
      });
    });

    // Register REST API routes
    registerRoutes(this.app);

    // Start GraphQL server if enabled
    if (config.enableGraphQL) {
      await startGraphQLServer(this.app);
    }

    logger.info('Routes registered successfully');
  }

  private async initializeWebSocket(): Promise<void> {
    if (config.enableWebSocket) {
      logger.info('Initializing WebSocket server...');
      setupWebSocket(this.io);
      logger.info('WebSocket server initialized');
    }
  }

  private async startArticleProcessing(): Promise<void> {
    if (config.enableAutoSync) {
      logger.info('Starting automatic article processing...');
      await this.articleProcessor.start();
      logger.info('Article processor started');
    }
  }

  private async startMetrics(): Promise<void> {
    if (config.enableMetrics) {
      logger.info('Starting metrics server...');
      await startMetricsServer();
      logger.info(`Metrics server started on port ${config.prometheusPort}`);
    }
  }

  public async start(): Promise<void> {
    try {
      logger.info('🚀 Starting Knowledge Graph Builder...');
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info(`API Version: ${config.apiVersion}`);

      // Initialize components
      await this.initializeDatabases();
      await this.initializeMiddleware();
      await this.initializeRoutes();
      await this.initializeWebSocket();
      await this.startArticleProcessing();
      await this.startMetrics();

      // Start HTTP server
      this.httpServer.listen(config.port, config.host, () => {
        logger.info(`✅ Server running on http://${config.host}:${config.port}`);
        logger.info(`📊 Metrics available at http://${config.host}:${config.prometheusPort}/metrics`);
        logger.info('🧠 Knowledge Graph Builder is ready!');
      });

      // Setup graceful shutdown
      process.on('SIGTERM', () => gracefulShutdown(this.httpServer));
      process.on('SIGINT', () => gracefulShutdown(this.httpServer));
    } catch (error) {
      logger.error('Failed to start application:', error);
      process.exit(1);
    }
  }
}

// Bootstrap application
const app = new KnowledgeGraphBuilder();
app.start();

export default app;
