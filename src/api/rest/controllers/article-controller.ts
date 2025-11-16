/**
 * Article Controller
 * Handles HTTP requests for article processing operations
 */

import { Request, Response } from 'express';
import { ArticleProcessor, Article } from '../../../services/ingestion/processor';
import { logger } from '../../../utils/logger';

export class ArticleController {
  private processor: ArticleProcessor;

  constructor() {
    this.processor = new ArticleProcessor();
  }

  /**
   * Process a single article
   */
  public processArticle = async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        articleId,
        content,
        title,
        url,
        source,
        publishedAt,
        metadata,
      } = req.body;

      const article: Article = {
        id: articleId,
        content,
        title,
        url,
        source,
        publishedAt: publishedAt ? new Date(publishedAt) : undefined,
        metadata,
      };

      await this.processor.enqueue(article);

      res.json({
        message: 'Article queued for processing',
        articleId,
      });
    } catch (error) {
      logger.error('Error processing article:', error);
      res.status(500).json({
        error: {
          message: 'Failed to process article',
          status: 500,
        },
      });
    }
  };

  /**
   * Process multiple articles in batch
   */
  public processBatch = async (req: Request, res: Response): Promise<void> => {
    try {
      const { articles } = req.body;

      for (const article of articles) {
        await this.processor.enqueue(article);
      }

      res.json({
        message: `${articles.length} articles queued for processing`,
        count: articles.length,
      });
    } catch (error) {
      logger.error('Error processing batch:', error);
      res.status(500).json({
        error: {
          message: 'Failed to process batch',
          status: 500,
        },
      });
    }
  };

  /**
   * Trigger sync from SynthoraAI
   */
  public syncFromSynthoraAI = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.processor.syncFromSynthoraAI();

      res.json({
        message: 'Sync from SynthoraAI completed successfully',
      });
    } catch (error) {
      logger.error('Error syncing from SynthoraAI:', error);
      res.status(500).json({
        error: {
          message: 'Failed to sync from SynthoraAI',
          status: 500,
        },
      });
    }
  };

  /**
   * Get queue statistics
   */
  public getQueueStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = await this.processor.getQueueStats();

      res.json({
        data: stats,
      });
    } catch (error) {
      logger.error('Error getting queue stats:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get queue statistics',
          status: 500,
        },
      });
    }
  };

  /**
   * Handle webhook from SynthoraAI
   */
  public handleWebhook = async (req: Request, res: Response): Promise<void> => {
    try {
      const { event, articleId, content, metadata } = req.body;

      if (event !== 'article.created') {
        res.status(400).json({
          error: {
            message: 'Unsupported event type',
            status: 400,
          },
        });
        return;
      }

      const article: Article = {
        id: articleId,
        content: content || metadata?.content,
        title: metadata?.title,
        url: metadata?.url,
        source: metadata?.source,
        publishedAt: metadata?.publishedAt ? new Date(metadata.publishedAt) : undefined,
        metadata,
      };

      await this.processor.enqueue(article);

      res.json({
        message: 'Webhook processed successfully',
        articleId,
      });
    } catch (error) {
      logger.error('Error handling webhook:', error);
      res.status(500).json({
        error: {
          message: 'Failed to process webhook',
          status: 500,
        },
      });
    }
  };
}

export default ArticleController;
