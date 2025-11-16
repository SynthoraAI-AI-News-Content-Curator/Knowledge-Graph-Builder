/**
 * Graph Service
 * Manages knowledge graph operations in Neo4j
 */

import { Driver, Session } from 'neo4j-driver';
import { getNeo4jDriver } from '../../utils/database';
import { logger } from '../../utils/logger';
import { metrics, timeOperation } from '../../utils/metrics';
import { Entity, EntityType } from '../nlp/entity-extractor';
import { Relationship, RelationshipType } from '../nlp/relationship-detector';

export interface GraphNode {
  id: string;
  labels: string[];
  properties: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  type: string;
  sourceId: string;
  targetId: string;
  properties: Record<string, any>;
}

export interface GraphQueryResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export class GraphService {
  private driver: Driver;

  constructor() {
    this.driver = getNeo4jDriver();
  }

  /**
   * Create or update an entity node in the graph
   */
  public async upsertEntity(entity: Entity, articleId: string): Promise<string> {
    const session = this.driver.session();

    try {
      const result = await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'upsert-entity' },
        async () => {
          return await session.run(
            `
            MERGE (e:Entity {text: $text})
            ON CREATE SET
              e.id = randomUUID(),
              e.type = $type,
              e.confidence = $confidence,
              e.firstSeen = datetime(),
              e.mentions = 1,
              e.articles = [$articleId]
            ON MATCH SET
              e.mentions = e.mentions + 1,
              e.lastSeen = datetime(),
              e.articles = CASE
                WHEN NOT $articleId IN e.articles
                THEN e.articles + $articleId
                ELSE e.articles
              END,
              e.confidence = CASE
                WHEN $confidence > e.confidence
                THEN $confidence
                ELSE e.confidence
              END
            SET e:${entity.type}
            RETURN e.id as id
            `,
            {
              text: entity.text,
              type: entity.type,
              confidence: entity.confidence,
              articleId,
            }
          );
        }
      );

      const id = result.records[0]?.get('id');

      // Update metrics
      metrics.activeGraphNodes.set({ type: entity.type }, 1);

      logger.debug(`Upserted entity: ${entity.text} (${entity.type})`);

      return id;
    } catch (error) {
      logger.error('Failed to upsert entity:', error);
      metrics.errors.inc({ type: 'graph', operation: 'upsert-entity' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Create a relationship between two entities
   */
  public async createRelationship(
    relationship: Relationship,
    articleId: string
  ): Promise<void> {
    const session = this.driver.session();

    try {
      await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'create-relationship' },
        async () => {
          await session.run(
            `
            MATCH (source:Entity {text: $source})
            MATCH (target:Entity {text: $target})
            MERGE (source)-[r:${relationship.type}]->(target)
            ON CREATE SET
              r.id = randomUUID(),
              r.confidence = $confidence,
              r.evidence = $evidence,
              r.firstSeen = datetime(),
              r.count = 1,
              r.articles = [$articleId]
            ON MATCH SET
              r.count = r.count + 1,
              r.lastSeen = datetime(),
              r.articles = CASE
                WHEN NOT $articleId IN r.articles
                THEN r.articles + $articleId
                ELSE r.articles
              END,
              r.confidence = CASE
                WHEN $confidence > r.confidence
                THEN $confidence
                ELSE r.confidence
              END
            RETURN r
            `,
            {
              source: relationship.source,
              target: relationship.target,
              confidence: relationship.confidence,
              evidence: relationship.evidence || '',
              articleId,
            }
          );
        }
      );

      // Update metrics
      metrics.activeGraphRelationships.set({ type: relationship.type }, 1);

      logger.debug(
        `Created relationship: ${relationship.source} -[${relationship.type}]-> ${relationship.target}`
      );
    } catch (error) {
      logger.error('Failed to create relationship:', error);
      metrics.errors.inc({ type: 'graph', operation: 'create-relationship' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Get entity by ID or text
   */
  public async getEntity(identifier: string): Promise<GraphNode | null> {
    const session = this.driver.session();

    try {
      const result = await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'get-entity' },
        async () => {
          return await session.run(
            `
            MATCH (e:Entity)
            WHERE e.id = $identifier OR e.text = $identifier
            RETURN e
            `,
            { identifier }
          );
        }
      );

      if (result.records.length === 0) {
        return null;
      }

      const node = result.records[0].get('e');
      return this.mapNodeToGraphNode(node);
    } catch (error) {
      logger.error('Failed to get entity:', error);
      metrics.errors.inc({ type: 'graph', operation: 'get-entity' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Search entities by text (fuzzy search)
   */
  public async searchEntities(
    query: string,
    type?: EntityType,
    limit: number = 10
  ): Promise<GraphNode[]> {
    const session = this.driver.session();

    try {
      const typeFilter = type ? `AND e.type = $type` : '';

      const result = await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'search-entities' },
        async () => {
          return await session.run(
            `
            MATCH (e:Entity)
            WHERE toLower(e.text) CONTAINS toLower($query) ${typeFilter}
            RETURN e
            ORDER BY e.mentions DESC
            LIMIT $limit
            `,
            { query, type, limit }
          );
        }
      );

      return result.records.map((record) =>
        this.mapNodeToGraphNode(record.get('e'))
      );
    } catch (error) {
      logger.error('Failed to search entities:', error);
      metrics.errors.inc({ type: 'graph', operation: 'search-entities' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Get relationships for an entity
   */
  public async getEntityRelationships(
    entityId: string,
    direction: 'in' | 'out' | 'both' = 'both',
    limit: number = 20
  ): Promise<GraphEdge[]> {
    const session = this.driver.session();

    try {
      let pattern;
      switch (direction) {
        case 'in':
          pattern = '()-[r]->(e)';
          break;
        case 'out':
          pattern = '(e)-[r]->()';
          break;
        default:
          pattern = '(e)-[r]-()';
      }

      const result = await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'get-relationships' },
        async () => {
          return await session.run(
            `
            MATCH (e:Entity {id: $entityId})
            MATCH ${pattern}
            RETURN r
            LIMIT $limit
            `,
            { entityId, limit }
          );
        }
      );

      return result.records.map((record) =>
        this.mapRelationshipToGraphEdge(record.get('r'))
      );
    } catch (error) {
      logger.error('Failed to get relationships:', error);
      metrics.errors.inc({ type: 'graph', operation: 'get-relationships' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Execute custom Cypher query
   */
  public async executeQuery(
    cypher: string,
    parameters: Record<string, any> = {}
  ): Promise<any> {
    const session = this.driver.session();

    try {
      const result = await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'custom-query' },
        async () => {
          return await session.run(cypher, parameters);
        }
      );

      return result.records.map((record) => record.toObject());
    } catch (error) {
      logger.error('Failed to execute query:', error);
      metrics.errors.inc({ type: 'graph', operation: 'custom-query' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Find shortest path between two entities
   */
  public async findShortestPath(
    sourceId: string,
    targetId: string,
    maxDepth: number = 5
  ): Promise<GraphQueryResult> {
    const session = this.driver.session();

    try {
      const result = await timeOperation(
        metrics.graphQueryDuration,
        { operation: 'shortest-path' },
        async () => {
          return await session.run(
            `
            MATCH (source:Entity {id: $sourceId})
            MATCH (target:Entity {id: $targetId})
            MATCH path = shortestPath((source)-[*..${maxDepth}]-(target))
            RETURN nodes(path) as nodes, relationships(path) as relationships
            `,
            { sourceId, targetId }
          );
        }
      );

      if (result.records.length === 0) {
        return { nodes: [], edges: [] };
      }

      const nodes = result.records[0]
        .get('nodes')
        .map((node: any) => this.mapNodeToGraphNode(node));
      const edges = result.records[0]
        .get('relationships')
        .map((rel: any) => this.mapRelationshipToGraphEdge(rel));

      return { nodes, edges };
    } catch (error) {
      logger.error('Failed to find shortest path:', error);
      metrics.errors.inc({ type: 'graph', operation: 'shortest-path' });
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Get graph statistics
   */
  public async getStatistics(): Promise<Record<string, any>> {
    const session = this.driver.session();

    try {
      const result = await session.run(`
        MATCH (e:Entity)
        WITH count(e) as totalNodes, collect(distinct e.type) as nodeTypes
        MATCH ()-[r]->()
        WITH totalNodes, nodeTypes, count(r) as totalRelationships, collect(distinct type(r)) as relationshipTypes
        RETURN {
          totalNodes: totalNodes,
          totalRelationships: totalRelationships,
          nodeTypes: nodeTypes,
          relationshipTypes: relationshipTypes
        } as stats
      `);

      return result.records[0]?.get('stats') || {};
    } catch (error) {
      logger.error('Failed to get statistics:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Get trending entities (most mentioned recently)
   */
  public async getTrendingEntities(
    days: number = 30,
    limit: number = 10
  ): Promise<GraphNode[]> {
    const session = this.driver.session();

    try {
      const result = await session.run(
        `
        MATCH (e:Entity)
        WHERE e.lastSeen >= datetime() - duration({days: $days})
        RETURN e
        ORDER BY e.mentions DESC
        LIMIT $limit
        `,
        { days, limit }
      );

      return result.records.map((record) =>
        this.mapNodeToGraphNode(record.get('e'))
      );
    } catch (error) {
      logger.error('Failed to get trending entities:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Map Neo4j node to GraphNode
   */
  private mapNodeToGraphNode(node: any): GraphNode {
    return {
      id: node.properties.id,
      labels: node.labels,
      properties: node.properties,
    };
  }

  /**
   * Map Neo4j relationship to GraphEdge
   */
  private mapRelationshipToGraphEdge(relationship: any): GraphEdge {
    return {
      id: relationship.properties.id,
      type: relationship.type,
      sourceId: relationship.start.toString(),
      targetId: relationship.end.toString(),
      properties: relationship.properties,
    };
  }

  /**
   * Create indexes for better performance
   */
  public async createIndexes(): Promise<void> {
    const session = this.driver.session();

    try {
      const indexes = [
        'CREATE INDEX entity_text IF NOT EXISTS FOR (e:Entity) ON (e.text)',
        'CREATE INDEX entity_type IF NOT EXISTS FOR (e:Entity) ON (e.type)',
        'CREATE INDEX entity_id IF NOT EXISTS FOR (e:Entity) ON (e.id)',
      ];

      for (const index of indexes) {
        await session.run(index);
      }

      logger.info('Indexes created successfully');
    } catch (error) {
      logger.error('Failed to create indexes:', error);
      throw error;
    } finally {
      await session.close();
    }
  }
}

export default GraphService;
