/**
 * GraphQL Schema Definition
 */

export const typeDefs = `#graphql
  # Entity Types
  enum EntityType {
    PERSON
    ORGANIZATION
    LOCATION
    EVENT
    POLICY
    DATE
    TOPIC
    MONEY
    LAW
    POSITION
  }

  # Relationship Types
  enum RelationshipType {
    WORKS_FOR
    LOCATED_IN
    MENTIONS
    RELATED_TO
    IMPLEMENTS
    PARTICIPATES_IN
    REGULATES
    FUNDED_BY
    COLLABORATES_WITH
    REPORTS_TO
    OWNS
    PART_OF
    SUPPORTS
    OPPOSES
    SUCCEEDS
    PRECEDES
  }

  # Entity
  type Entity {
    id: ID!
    text: String!
    type: EntityType!
    confidence: Float!
    mentions: Int
    firstSeen: String
    lastSeen: String
    articles: [String!]
    relationships(direction: Direction, limit: Int): [Relationship!]!
  }

  # Relationship
  type Relationship {
    id: ID!
    type: RelationshipType!
    source: Entity!
    target: Entity!
    confidence: Float!
    evidence: String
    count: Int
    firstSeen: String
    lastSeen: String
    articles: [String!]
  }

  # Graph Statistics
  type GraphStats {
    totalNodes: Int!
    totalRelationships: Int!
    nodeTypes: [String!]!
    relationshipTypes: [String!]!
  }

  # Path between entities
  type Path {
    nodes: [Entity!]!
    relationships: [Relationship!]!
    hops: Int!
  }

  # Processing result
  type ProcessingResult {
    articleId: String!
    success: Boolean!
    entitiesCount: Int!
    relationshipsCount: Int!
    processingTime: Int!
    error: String
  }

  # Direction enum
  enum Direction {
    IN
    OUT
    BOTH
  }

  # Queries
  type Query {
    # Get entity by ID
    entity(id: ID!): Entity

    # Search entities
    searchEntities(
      query: String!
      type: EntityType
      limit: Int
    ): [Entity!]!

    # Get trending entities
    trendingEntities(days: Int, limit: Int): [Entity!]!

    # Find shortest path between two entities
    findPath(source: ID!, target: ID!, maxDepth: Int): Path

    # Get graph statistics
    graphStats: GraphStats!

    # Get all relationships
    relationships(
      source: String
      target: String
      type: RelationshipType
      limit: Int
    ): [Relationship!]!
  }

  # Mutations
  type Mutation {
    # Process a single article
    processArticle(
      articleId: String!
      content: String!
      title: String
      url: String
      source: String
      publishedAt: String
    ): ProcessingResult!

    # Sync from SynthoraAI
    syncFromSynthoraAI: String!

    # Execute custom Cypher query (admin only)
    executeQuery(cypher: String!, parameters: String): String!
  }

  # Subscriptions
  type Subscription {
    # Subscribe to article processing events
    articleProcessed: ProcessingResult!

    # Subscribe to new entities
    newEntity: Entity!

    # Subscribe to new relationships
    newRelationship: Relationship!
  }
`;

export default typeDefs;
