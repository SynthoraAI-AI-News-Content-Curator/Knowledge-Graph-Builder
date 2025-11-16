/**
 * Entity Controller
 * Handles HTTP requests for entity-related operations
 */

import { Request, Response } from 'express';
import { GraphService } from '../../../services/graph/graph-service';
import { logger } from '../../../utils/logger';
import { EntityType } from '../../../services/nlp/entity-extractor';

export class EntityController {
  private graphService: GraphService;

  constructor() {
    this.graphService = new GraphService();
  }

  /**
   * Get entity by ID
   */
  public getEntity = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const entity = await this.graphService.getEntity(id);

      if (!entity) {
        res.status(404).json({
          error: {
            message: 'Entity not found',
            status: 404,
          },
        });
        return;
      }

      res.json({
        data: entity,
      });
    } catch (error) {
      logger.error('Error getting entity:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get entity',
          status: 500,
        },
      });
    }
  };

  /**
   * Search entities
   */
  public searchEntities = async (req: Request, res: Response): Promise<void> => {
    try {
      const query = req.query.q as string;
      const type = req.query.type as EntityType | undefined;
      const limit = parseInt(req.query.limit as string) || 10;

      const entities = await this.graphService.searchEntities(query, type, limit);

      res.json({
        data: entities,
        count: entities.length,
        query: {
          q: query,
          type,
          limit,
        },
      });
    } catch (error) {
      logger.error('Error searching entities:', error);
      res.status(500).json({
        error: {
          message: 'Failed to search entities',
          status: 500,
        },
      });
    }
  };

  /**
   * Get relationships for an entity
   */
  public getRelationships = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const direction = (req.query.direction as 'in' | 'out' | 'both') || 'both';
      const limit = parseInt(req.query.limit as string) || 20;

      const relationships = await this.graphService.getEntityRelationships(
        id,
        direction,
        limit
      );

      res.json({
        data: relationships,
        count: relationships.length,
        entityId: id,
        direction,
        limit,
      });
    } catch (error) {
      logger.error('Error getting relationships:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get relationships',
          status: 500,
        },
      });
    }
  };

  /**
   * Get trending entities
   */
  public getTrending = async (req: Request, res: Response): Promise<void> => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const limit = parseInt(req.query.limit as string) || 10;

      const entities = await this.graphService.getTrendingEntities(days, limit);

      res.json({
        data: entities,
        count: entities.length,
        period: {
          days,
        },
      });
    } catch (error) {
      logger.error('Error getting trending entities:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get trending entities',
          status: 500,
        },
      });
    }
  };
}

export default EntityController;
