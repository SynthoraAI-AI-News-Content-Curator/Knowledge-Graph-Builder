/**
 * Relationship Controller
 * Handles HTTP requests for relationship-related operations
 */

import { Request, Response } from 'express';
import { GraphService } from '../../../services/graph/graph-service';
import { logger } from '../../../utils/logger';

export class RelationshipController {
  private graphService: GraphService;

  constructor() {
    this.graphService = new GraphService();
  }

  /**
   * Get relationships with optional filters
   */
  public getRelationships = async (req: Request, res: Response): Promise<void> => {
    try {
      const source = req.query.source as string | undefined;
      const target = req.query.target as string | undefined;
      const type = req.query.type as string | undefined;
      const limit = parseInt(req.query.limit as string) || 20;

      let cypher = 'MATCH ()-[r]->() ';
      const parameters: Record<string, any> = { limit };
      const conditions: string[] = [];

      if (source) {
        conditions.push('startNode(r).text = $source');
        parameters.source = source;
      }

      if (target) {
        conditions.push('endNode(r).text = $target');
        parameters.target = target;
      }

      if (type) {
        conditions.push('type(r) = $type');
        parameters.type = type;
      }

      if (conditions.length > 0) {
        cypher += `WHERE ${conditions.join(' AND ')} `;
      }

      cypher += 'RETURN r LIMIT $limit';

      const result = await this.graphService.executeQuery(cypher, parameters);

      res.json({
        data: result,
        count: result.length,
        filters: { source, target, type, limit },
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
}

export default RelationshipController;
