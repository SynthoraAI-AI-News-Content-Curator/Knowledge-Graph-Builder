/**
 * GraphQL Resolvers
 */

import { GraphService } from '../../services/graph/graph-service';
import { ArticleProcessor } from '../../services/ingestion/processor';
import { EntityType } from '../../services/nlp/entity-extractor';
import { RelationshipType } from '../../services/nlp/relationship-detector';

const graphService = new GraphService();
const articleProcessor = new ArticleProcessor();

export const resolvers = {
  Query: {
    // Get entity by ID
    entity: async (_: any, { id }: { id: string }) => {
      return await graphService.getEntity(id);
    },

    // Search entities
    searchEntities: async (
      _: any,
      { query, type, limit = 10 }: { query: string; type?: EntityType; limit?: number }
    ) => {
      return await graphService.searchEntities(query, type, limit);
    },

    // Get trending entities
    trendingEntities: async (
      _: any,
      { days = 30, limit = 10 }: { days?: number; limit?: number }
    ) => {
      return await graphService.getTrendingEntities(days, limit);
    },

    // Find shortest path
    findPath: async (
      _: any,
      {
        source,
        target,
        maxDepth = 5,
      }: { source: string; target: string; maxDepth?: number }
    ) => {
      const result = await graphService.findShortestPath(source, target, maxDepth);
      return {
        nodes: result.nodes,
        relationships: result.edges,
        hops: result.nodes.length - 1,
      };
    },

    // Get graph statistics
    graphStats: async () => {
      return await graphService.getStatistics();
    },

    // Get relationships
    relationships: async (
      _: any,
      {
        source,
        target,
        type,
        limit = 20,
      }: {
        source?: string;
        target?: string;
        type?: RelationshipType;
        limit?: number;
      }
    ) => {
      let cypher = 'MATCH (s)-[r]->(t) ';
      const parameters: Record<string, any> = { limit };
      const conditions: string[] = [];

      if (source) {
        conditions.push('s.text = $source');
        parameters.source = source;
      }

      if (target) {
        conditions.push('t.text = $target');
        parameters.target = target;
      }

      if (type) {
        conditions.push('type(r) = $type');
        parameters.type = type;
      }

      if (conditions.length > 0) {
        cypher += `WHERE ${conditions.join(' AND ')} `;
      }

      cypher += 'RETURN s, r, t LIMIT $limit';

      const results = await graphService.executeQuery(cypher, parameters);

      return results.map((row: any) => ({
        id: row.r.properties.id,
        type: row.r.type,
        source: {
          id: row.s.properties.id,
          ...row.s.properties,
        },
        target: {
          id: row.t.properties.id,
          ...row.t.properties,
        },
        ...row.r.properties,
      }));
    },
  },

  Mutation: {
    // Process article
    processArticle: async (
      _: any,
      {
        articleId,
        content,
        title,
        url,
        source,
        publishedAt,
      }: {
        articleId: string;
        content: string;
        title?: string;
        url?: string;
        source?: string;
        publishedAt?: string;
      }
    ) => {
      await articleProcessor.enqueue({
        id: articleId,
        content,
        title,
        url,
        source,
        publishedAt: publishedAt ? new Date(publishedAt) : undefined,
      });

      return {
        articleId,
        success: true,
        entitiesCount: 0,
        relationshipsCount: 0,
        processingTime: 0,
      };
    },

    // Sync from SynthoraAI
    syncFromSynthoraAI: async () => {
      await articleProcessor.syncFromSynthoraAI();
      return 'Sync completed successfully';
    },

    // Execute custom query
    executeQuery: async (
      _: any,
      { cypher, parameters }: { cypher: string; parameters?: string }
    ) => {
      const params = parameters ? JSON.parse(parameters) : {};
      const result = await graphService.executeQuery(cypher, params);
      return JSON.stringify(result);
    },
  },

  Entity: {
    // Resolve relationships for an entity
    relationships: async (
      parent: any,
      { direction = 'both', limit = 20 }: { direction?: string; limit?: number }
    ) => {
      const dir = direction.toLowerCase() as 'in' | 'out' | 'both';
      return await graphService.getEntityRelationships(parent.id, dir, limit);
    },
  },

  Relationship: {
    // Resolve source entity
    source: async (parent: any) => {
      return await graphService.getEntity(parent.sourceId);
    },

    // Resolve target entity
    target: async (parent: any) => {
      return await graphService.getEntity(parent.targetId);
    },
  },
};

export default resolvers;
