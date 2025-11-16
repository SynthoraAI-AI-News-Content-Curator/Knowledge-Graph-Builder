/**
 * Article Processing Service
 * Orchestrates the end-to-end pipeline for processing articles into the knowledge graph
 */

import axios from 'axios';
import Bull, { Queue, Job } from 'bull';
import { getRedisClient } from '../../utils/database';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import { metrics } from '../../utils/metrics';
import { EntityExtractor } from '../nlp/entity-extractor';
import { RelationshipDetector } from '../nlp/relationship-detector';
import { GraphService } from '../graph/graph-service';

export interface Article {
  id: string;
  title: string;
  content: string;
  url?: string;
  source?: string;
  publishedAt?: Date;
  metadata?: Record<string, any>;
}

export interface ProcessingResult {
  articleId: string;
  success: boolean;
  entitiesCount: number;
  relationshipsCount: number;
  processingTime: number;
  error?: string;
}

export class ArticleProcessor {
  private queue: Queue;
  private entityExtractor: EntityExtractor;
  private relationshipDetector: RelationshipDetector;
  private graphService: GraphService;
  private isProcessing: boolean = false;

  constructor() {
    const redisClient = getRedisClient();

    this.queue = new Bull('article-processing', {
      redis: {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
      },
      settings: {
        maxStalledCount: config.queue.retryAttempts,
        stalledInterval: 30000,
      },
    });

    this.entityExtractor = new EntityExtractor();
    this.relationshipDetector = new RelationshipDetector();
    this.graphService = new GraphService();

    this.setupQueue();
  }

  /**
   * Setup queue event handlers and processors
   */
  private setupQueue(): void {
    // Process jobs
    this.queue.process(config.queue.concurrency, async (job: Job<Article>) => {
      return await this.processArticle(job.data);
    });

    // Event handlers
    this.queue.on('completed', (job: Job, result: ProcessingResult) => {
      logger.info(`Article ${job.data.id} processed successfully`, {
        entitiesCount: result.entitiesCount,
        relationshipsCount: result.relationshipsCount,
        processingTime: result.processingTime,
      });
      metrics.articlesProcessed.inc({ status: 'success' });
    });

    this.queue.on('failed', (job: Job, error: Error) => {
      logger.error(`Article ${job.data.id} processing failed:`, error);
      metrics.articlesProcessed.inc({ status: 'failed' });
      metrics.errors.inc({ type: 'processing', operation: 'article' });
    });

    this.queue.on('stalled', (job: Job) => {
      logger.warn(`Article ${job.data.id} processing stalled`);
    });

    // Update queue size metric
    setInterval(async () => {
      const count = await this.queue.count();
      metrics.queueSize.set({ queue: 'article-processing' }, count);
    }, 10000); // Every 10 seconds
  }

  /**
   * Add article to processing queue
   */
  public async enqueue(article: Article): Promise<void> {
    try {
      await this.queue.add(article, {
        attempts: config.queue.retryAttempts,
        backoff: {
          type: 'exponential',
          delay: config.queue.retryDelay,
        },
        removeOnComplete: true,
        removeOnFail: false,
      });

      logger.info(`Article ${article.id} added to queue`);
    } catch (error) {
      logger.error('Failed to enqueue article:', error);
      throw error;
    }
  }

  /**
   * Process a single article
   */
  private async processArticle(article: Article): Promise<ProcessingResult> {
    const startTime = Date.now();

    try {
      logger.info(`Processing article: ${article.id}`);

      // Step 1: Extract entities
      const { entities } = await this.entityExtractor.extract(article.content);
      logger.debug(`Extracted ${entities.length} entities from article ${article.id}`);

      // Step 2: Detect relationships
      const { relationships } = await this.relationshipDetector.detect(
        article.content,
        entities
      );
      logger.debug(
        `Detected ${relationships.length} relationships from article ${article.id}`
      );

      // Step 3: Upsert entities into graph
      for (const entity of entities) {
        await this.graphService.upsertEntity(entity, article.id);
      }

      // Step 4: Create relationships in graph
      for (const relationship of relationships) {
        await this.graphService.createRelationship(relationship, article.id);
      }

      const processingTime = Date.now() - startTime;

      return {
        articleId: article.id,
        success: true,
        entitiesCount: entities.length,
        relationshipsCount: relationships.length,
        processingTime,
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      logger.error(`Failed to process article ${article.id}:`, error);

      return {
        articleId: article.id,
        success: false,
        entitiesCount: 0,
        relationshipsCount: 0,
        processingTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Fetch articles from SynthoraAI and process them
   */
  public async syncFromSynthoraAI(): Promise<void> {
    try {
      logger.info('Syncing articles from SynthoraAI...');

      const response = await axios.get(
        `${config.synthoraai.apiUrl}/api/articles`,
        {
          headers: {
            Authorization: `Bearer ${config.synthoraai.apiKey}`,
          },
          params: {
            limit: 100,
            sort: '-fetchedAt', // Get latest articles
          },
        }
      );

      const articles: any[] = response.data.articles || response.data;

      logger.info(`Fetched ${articles.length} articles from SynthoraAI`);

      // Add articles to processing queue
      for (const article of articles) {
        await this.enqueue({
          id: article._id || article.id,
          title: article.title,
          content: article.content || article.summary,
          url: article.url,
          source: article.source,
          publishedAt: article.publishedAt || article.fetchedAt,
          metadata: {
            topics: article.topics,
            rating: article.rating,
          },
        });
      }

      logger.info(`Enqueued ${articles.length} articles for processing`);
    } catch (error) {
      logger.error('Failed to sync from SynthoraAI:', error);
      throw error;
    }
  }

  /**
   * Start automatic syncing from SynthoraAI
   */
  public async start(): Promise<void> {
    if (this.isProcessing) {
      logger.warn('Article processor already running');
      return;
    }

    this.isProcessing = true;
    logger.info('Starting automatic article processing...');

    // Initial sync
    await this.syncFromSynthoraAI();

    // Schedule periodic syncs
    setInterval(async () => {
      try {
        await this.syncFromSynthoraAI();
      } catch (error) {
        logger.error('Periodic sync failed:', error);
      }
    }, config.synthoraai.pollInterval);
  }

  /**
   * Stop the processor
   */
  public async stop(): Promise<void> {
    this.isProcessing = false;
    await this.queue.close();
    logger.info('Article processor stopped');
  }

  /**
   * Get queue statistics
   */
  public async getQueueStats(): Promise<Record<string, any>> {
    const [waiting, active, completed, failed] = await Promise.all([
      this.queue.getWaitingCount(),
      this.queue.getActiveCount(),
      this.queue.getCompletedCount(),
      this.queue.getFailedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      total: waiting + active + completed + failed,
    };
  }
}

export default ArticleProcessor;
