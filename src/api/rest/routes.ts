/**
 * REST API Routes
 */

import { Application, Router } from 'express';
import { body, query, param } from 'express-validator';
import { handleValidationErrors } from '../../utils/middleware';
import { EntityController } from './controllers/entity-controller';
import { RelationshipController } from './controllers/relationship-controller';
import { GraphController } from './controllers/graph-controller';
import { ArticleController } from './controllers/article-controller';
import { config } from '../../config';

const API_PREFIX = `/api/${config.apiVersion}`;

export function registerRoutes(app: Application): void {
  const router = Router();

  // Initialize controllers
  const entityController = new EntityController();
  const relationshipController = new RelationshipController();
  const graphController = new GraphController();
  const articleController = new ArticleController();

  // ==================== Entity Routes ====================

  /**
   * @route   GET /api/v1/entities/:id
   * @desc    Get entity by ID
   * @access  Public
   */
  router.get(
    '/entities/:id',
    [param('id').notEmpty().withMessage('Entity ID is required')],
    handleValidationErrors,
    entityController.getEntity
  );

  /**
   * @route   GET /api/v1/entities/search
   * @desc    Search entities
   * @access  Public
   */
  router.get(
    '/entities/search',
    [
      query('q').notEmpty().withMessage('Search query is required'),
      query('type').optional().isString(),
      query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    ],
    handleValidationErrors,
    entityController.searchEntities
  );

  /**
   * @route   GET /api/v1/entities/:id/relationships
   * @desc    Get relationships for an entity
   * @access  Public
   */
  router.get(
    '/entities/:id/relationships',
    [
      param('id').notEmpty().withMessage('Entity ID is required'),
      query('direction')
        .optional()
        .isIn(['in', 'out', 'both'])
        .withMessage('Direction must be in, out, or both'),
      query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    ],
    handleValidationErrors,
    entityController.getRelationships
  );

  /**
   * @route   GET /api/v1/entities/trending
   * @desc    Get trending entities
   * @access  Public
   */
  router.get(
    '/entities/trending',
    [
      query('days').optional().isInt({ min: 1, max: 365 }).toInt(),
      query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    ],
    handleValidationErrors,
    entityController.getTrending
  );

  // ==================== Relationship Routes ====================

  /**
   * @route   GET /api/v1/relationships
   * @desc    Get relationships with optional filters
   * @access  Public
   */
  router.get(
    '/relationships',
    [
      query('source').optional().isString(),
      query('target').optional().isString(),
      query('type').optional().isString(),
      query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    ],
    handleValidationErrors,
    relationshipController.getRelationships
  );

  // ==================== Graph Routes ====================

  /**
   * @route   POST /api/v1/graph/query
   * @desc    Execute custom Cypher query
   * @access  Public (should be authenticated in production)
   */
  router.post(
    '/graph/query',
    [
      body('cypher').notEmpty().withMessage('Cypher query is required'),
      body('parameters').optional().isObject(),
    ],
    handleValidationErrors,
    graphController.executeQuery
  );

  /**
   * @route   GET /api/v1/graph/path
   * @desc    Find shortest path between two entities
   * @access  Public
   */
  router.get(
    '/graph/path',
    [
      query('source').notEmpty().withMessage('Source entity ID is required'),
      query('target').notEmpty().withMessage('Target entity ID is required'),
      query('maxDepth').optional().isInt({ min: 1, max: 10 }).toInt(),
    ],
    handleValidationErrors,
    graphController.findPath
  );

  /**
   * @route   GET /api/v1/graph/stats
   * @desc    Get graph statistics
   * @access  Public
   */
  router.get('/graph/stats', graphController.getStatistics);

  /**
   * @route   GET /api/v1/graph/subgraph
   * @desc    Get subgraph around an entity
   * @access  Public
   */
  router.get(
    '/graph/subgraph/:entityId',
    [
      param('entityId').notEmpty().withMessage('Entity ID is required'),
      query('depth').optional().isInt({ min: 1, max: 5 }).toInt(),
      query('limit').optional().isInt({ min: 1, max: 200 }).toInt(),
    ],
    handleValidationErrors,
    graphController.getSubgraph
  );

  // ==================== Article Routes ====================

  /**
   * @route   POST /api/v1/articles/process
   * @desc    Process an article (extract entities and relationships)
   * @access  Public (should be authenticated in production)
   */
  router.post(
    '/articles/process',
    [
      body('articleId').notEmpty().withMessage('Article ID is required'),
      body('content').notEmpty().withMessage('Article content is required'),
      body('title').optional().isString(),
      body('url').optional().isURL(),
      body('source').optional().isString(),
      body('metadata').optional().isObject(),
    ],
    handleValidationErrors,
    articleController.processArticle
  );

  /**
   * @route   POST /api/v1/articles/batch
   * @desc    Process multiple articles
   * @access  Public (should be authenticated in production)
   */
  router.post(
    '/articles/batch',
    [body('articles').isArray().withMessage('Articles must be an array')],
    handleValidationErrors,
    articleController.processBatch
  );

  /**
   * @route   POST /api/v1/articles/sync
   * @desc    Trigger sync from SynthoraAI
   * @access  Public (should be authenticated in production)
   */
  router.post('/articles/sync', articleController.syncFromSynthoraAI);

  /**
   * @route   GET /api/v1/queue/stats
   * @desc    Get processing queue statistics
   * @access  Public
   */
  router.get('/queue/stats', articleController.getQueueStats);

  // ==================== Webhook Routes ====================

  /**
   * @route   POST /api/v1/webhook/synthoraai
   * @desc    Receive webhook from SynthoraAI when new articles are added
   * @access  Webhook (verify signature in production)
   */
  router.post('/webhook/synthoraai', articleController.handleWebhook);

  // Register all routes
  app.use(API_PREFIX, router);
}

export default registerRoutes;
