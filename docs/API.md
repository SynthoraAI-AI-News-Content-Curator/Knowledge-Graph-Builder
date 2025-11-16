# Knowledge Graph Builder API Documentation

## Base URL

```
Production: https://kg-builder.yourapp.com/api/v1
Development: http://localhost:4000/api/v1
```

## Authentication

Most endpoints are currently public but should be secured with JWT authentication in production.

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## REST API Endpoints

### Entities

#### Get Entity by ID

```http
GET /entities/:id
```

**Response:**
```json
{
  "data": {
    "id": "uuid",
    "labels": ["Entity", "PERSON"],
    "properties": {
      "text": "President Biden",
      "type": "PERSON",
      "confidence": 0.95,
      "mentions": 142,
      "firstSeen": "2024-01-01T00:00:00Z",
      "lastSeen": "2024-01-15T12:30:00Z"
    }
  }
}
```

#### Search Entities

```http
GET /entities/search?q=Biden&type=PERSON&limit=10
```

**Query Parameters:**
- `q` (required): Search query
- `type` (optional): Entity type filter
- `limit` (optional): Maximum results (default: 10, max: 100)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "labels": ["Entity", "PERSON"],
      "properties": {...}
    }
  ],
  "count": 5,
  "query": {
    "q": "Biden",
    "type": "PERSON",
    "limit": 10
  }
}
```

#### Get Entity Relationships

```http
GET /entities/:id/relationships?direction=both&limit=20
```

**Query Parameters:**
- `direction` (optional): `in`, `out`, or `both` (default: both)
- `limit` (optional): Maximum results (default: 20)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "type": "WORKS_FOR",
      "sourceId": "uuid1",
      "targetId": "uuid2",
      "properties": {
        "confidence": 0.92,
        "count": 15
      }
    }
  ],
  "count": 3,
  "entityId": "uuid",
  "direction": "both"
}
```

#### Get Trending Entities

```http
GET /entities/trending?days=30&limit=10
```

**Query Parameters:**
- `days` (optional): Time window in days (default: 30)
- `limit` (optional): Maximum results (default: 10)

### Relationships

#### Get Relationships

```http
GET /relationships?source=Biden&target=White House&type=WORKS_FOR&limit=20
```

**Query Parameters:**
- `source` (optional): Source entity text
- `target` (optional): Target entity text
- `type` (optional): Relationship type
- `limit` (optional): Maximum results (default: 20)

### Graph

#### Execute Custom Query

```http
POST /graph/query
Content-Type: application/json

{
  "cypher": "MATCH (n:Person) RETURN n LIMIT 10",
  "parameters": {}
}
```

**Response:**
```json
{
  "data": [...],
  "count": 10
}
```

#### Find Shortest Path

```http
GET /graph/path?source=uuid1&target=uuid2&maxDepth=5
```

**Query Parameters:**
- `source` (required): Source entity ID
- `target` (required): Target entity ID
- `maxDepth` (optional): Maximum path length (default: 5)

**Response:**
```json
{
  "data": {
    "nodes": [...],
    "edges": [...]
  },
  "path": {
    "source": "uuid1",
    "target": "uuid2",
    "found": true,
    "hops": 3
  }
}
```

#### Get Graph Statistics

```http
GET /graph/stats
```

**Response:**
```json
{
  "data": {
    "totalNodes": 15420,
    "totalRelationships": 28931,
    "nodeTypes": ["PERSON", "ORGANIZATION", "LOCATION", ...],
    "relationshipTypes": ["WORKS_FOR", "LOCATED_IN", ...]
  }
}
```

#### Get Subgraph

```http
GET /graph/subgraph/:entityId?depth=2&limit=100
```

**Query Parameters:**
- `depth` (optional): Traversal depth (default: 2)
- `limit` (optional): Maximum nodes (default: 100)

### Articles

#### Process Article

```http
POST /articles/process
Content-Type: application/json

{
  "articleId": "64a1f2d3e4b5c6a7d8e9f0",
  "content": "Article content here...",
  "title": "Article Title",
  "url": "https://example.com/article",
  "source": "government",
  "metadata": {}
}
```

**Response:**
```json
{
  "message": "Article queued for processing",
  "articleId": "64a1f2d3e4b5c6a7d8e9f0"
}
```

#### Process Batch

```http
POST /articles/batch
Content-Type: application/json

{
  "articles": [
    {
      "id": "article1",
      "content": "...",
      ...
    },
    ...
  ]
}
```

#### Sync from SynthoraAI

```http
POST /articles/sync
```

#### Get Queue Statistics

```http
GET /queue/stats
```

**Response:**
```json
{
  "data": {
    "waiting": 15,
    "active": 5,
    "completed": 1234,
    "failed": 12,
    "total": 1266
  }
}
```

### Webhooks

#### SynthoraAI Webhook

```http
POST /webhook/synthoraai
Content-Type: application/json

{
  "event": "article.created",
  "articleId": "64a1f2d3e4b5c6a7d8e9f0",
  "content": "...",
  "metadata": {...}
}
```

## GraphQL API

### Endpoint

```
/api/v1/graphql
```

### Example Queries

#### Get Entity

```graphql
query GetEntity($id: ID!) {
  entity(id: $id) {
    id
    text
    type
    confidence
    mentions
    relationships(direction: BOTH, limit: 10) {
      id
      type
      target {
        id
        text
        type
      }
      confidence
    }
  }
}
```

#### Search Entities

```graphql
query SearchEntities($query: String!, $type: EntityType, $limit: Int) {
  searchEntities(query: $query, type: $type, limit: $limit) {
    id
    text
    type
    confidence
    mentions
  }
}
```

#### Find Path

```graphql
query FindPath($source: ID!, $target: ID!, $maxDepth: Int) {
  findPath(source: $source, target: $target, maxDepth: $maxDepth) {
    nodes {
      id
      text
      type
    }
    relationships {
      id
      type
      confidence
    }
    hops
  }
}
```

#### Process Article

```graphql
mutation ProcessArticle(
  $articleId: String!
  $content: String!
  $title: String
  $url: String
) {
  processArticle(
    articleId: $articleId
    content: $content
    title: $title
    url: $url
  ) {
    articleId
    success
    entitiesCount
    relationshipsCount
    processingTime
  }
}
```

## WebSocket API

### Connection

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:4000');
```

### Events

#### Subscribe to Entities

```javascript
socket.emit('subscribe:entities', { type: 'PERSON', limit: 10 });

socket.on('entities:initial', (entities) => {
  console.log('Initial entities:', entities);
});
```

#### Search Entities

```javascript
socket.emit('search:entities', { query: 'Biden', type: 'PERSON', limit: 10 });

socket.on('search:results', (results) => {
  console.log('Search results:', results);
});
```

#### Get Graph Stats

```javascript
socket.emit('graph:stats');

socket.on('graph:stats', (stats) => {
  console.log('Graph statistics:', stats);
});
```

#### Find Path

```javascript
socket.emit('graph:findPath', {
  source: 'entity-id-1',
  target: 'entity-id-2',
  maxDepth: 5
});

socket.on('graph:path', (path) => {
  console.log('Path found:', path);
});
```

#### Get Trending Entities

```javascript
socket.emit('entities:trending', { days: 30, limit: 10 });

socket.on('entities:trending', (entities) => {
  console.log('Trending entities:', entities);
});
```

## Rate Limiting

Default rate limits:
- **Window**: 15 minutes
- **Max Requests**: 100 per window

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640000000
```

## Error Responses

All errors follow this format:

```json
{
  "error": {
    "message": "Error description",
    "status": 400,
    "timestamp": "2024-01-15T12:30:00Z",
    "path": "/api/v1/entities/invalid-id",
    "details": {
      // Additional error details (development only)
    }
  }
}
```

### Common Error Codes

- `400` - Bad Request (invalid parameters)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error (server error)
- `503` - Service Unavailable (service temporarily down)

## Metrics

Prometheus metrics available at:

```
http://localhost:9090/metrics
```

### Available Metrics

- `kg_articles_processed_total` - Total articles processed
- `kg_entities_extracted_total` - Total entities extracted
- `kg_relationships_created_total` - Total relationships created
- `kg_graph_query_duration_seconds` - Graph query duration
- `kg_ml_inference_duration_seconds` - ML inference duration
- `kg_api_request_duration_seconds` - API request duration
- `kg_active_graph_nodes` - Current node count
- `kg_active_graph_relationships` - Current relationship count
- `kg_queue_size` - Processing queue size
- `kg_errors_total` - Total errors

---

For more information, visit the [GitHub repository](https://github.com/SynthoraAI/Knowledge-Graph-Builder).
