/**
 * Graph Controller
 * Handles HTTP requests for graph-related operations
 */

import { Request, Response } from 'express';
import { GraphService } from '../../../services/graph/graph-service';
import { logger } from '../../../utils/logger';

export class GraphController {
  private graphService: GraphService;

  constructor() {
    this.graphService = new GraphService();
  }

  /**
   * Execute custom Cypher query
   */
  public executeQuery = async (req: Request, res: Response): Promise<void> => {
    try {
      const { cypher, parameters = {} } = req.body;

      const result = await this.graphService.executeQuery(cypher, parameters);

      res.json({
        data: result,
        count: result.length,
      });
    } catch (error) {
      logger.error('Error executing query:', error);
      res.status(500).json({
        error: {
          message: 'Failed to execute query',
          status: 500,
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }
  };

  /**
   * Find shortest path between two entities
   */
  public findPath = async (req: Request, res: Response): Promise<void> => {
    try {
      const source = req.query.source as string;
      const target = req.query.target as string;
      const maxDepth = parseInt(req.query.maxDepth as string) || 5;

      const result = await this.graphService.findShortestPath(source, target, maxDepth);

      res.json({
        data: result,
        path: {
          source,
          target,
          maxDepth,
          found: result.nodes.length > 0,
          hops: result.nodes.length - 1,
        },
      });
    } catch (error) {
      logger.error('Error finding path:', error);
      res.status(500).json({
        error: {
          message: 'Failed to find path',
          status: 500,
        },
      });
    }
  };

  /**
   * Get graph statistics
   */
  public getStatistics = async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = await this.graphService.getStatistics();

      res.json({
        data: stats,
      });
    } catch (error) {
      logger.error('Error getting statistics:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get statistics',
          status: 500,
        },
      });
    }
  };

  /**
   * Get subgraph around an entity
   */
  public getSubgraph = async (req: Request, res: Response): Promise<void> => {
    try {
      const { entityId } = req.params;
      const depth = parseInt(req.query.depth as string) || 2;
      const limit = parseInt(req.query.limit as string) || 100;

      // Custom Cypher query to get subgraph
      const result = await this.graphService.executeQuery(
        `
        MATCH (center:Entity {id: $entityId})
        CALL apoc.path.subgraphNodes(center, {
          maxLevel: $depth,
          limit: $limit
        })
        YIELD node
        WITH collect(node) as nodes
        MATCH (n1)-[r]-(n2)
        WHERE n1 IN nodes AND n2 IN nodes
        RETURN nodes, collect(r) as relationships
        `,
        { entityId, depth, limit }
      );

      res.json({
        data: result,
        center: entityId,
        depth,
      });
    } catch (error) {
      logger.error('Error getting subgraph:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get subgraph',
          status: 500,
        },
      });
    }
  };
}

export default GraphController;
