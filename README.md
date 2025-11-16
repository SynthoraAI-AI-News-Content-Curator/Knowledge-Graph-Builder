# 🧠 Knowledge-Graph-Builder for SynthoraAI

> **Intelligent Knowledge Graph Construction for AI-Powered Content Curation**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.11+-green)](https://www.python.org/)
[![Neo4j](https://img.shields.io/badge/Neo4j-5.x-008CC1)](https://neo4j.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED)](https://www.docker.com/)

## 🌟 Overview

The **Knowledge-Graph-Builder** is an advanced, AI-powered system designed to construct, maintain, and query knowledge graphs from curated articles in the SynthoraAI ecosystem. It extracts entities, identifies relationships, and builds a comprehensive knowledge graph that enables government officials and users to discover insights, track trends, and understand connections across thousands of articles.

### Key Features

- **🔍 Advanced Entity Extraction**: Uses state-of-the-art NLP models to identify people, organizations, locations, events, policies, and more
- **🔗 Relationship Detection**: Automatically discovers and classifies relationships between entities
- **📊 Graph Database**: Built on Neo4j for high-performance graph queries and traversals
- **🎨 Interactive Visualization**: Beautiful, interactive graph visualizations powered by D3.js and Cytoscape
- **🚀 RESTful & GraphQL APIs**: Flexible query interfaces for frontend integration
- **⚡ Real-time Updates**: Processes new articles as they're added to SynthoraAI
- **🤖 ML-Powered**: Leverages transformer models (BERT, GPT) for entity recognition and relationship extraction
- **🔐 Secure & Scalable**: Production-ready with authentication, rate limiting, and horizontal scaling
- **📈 Analytics Dashboard**: Track graph metrics, entity trends, and relationship patterns
- **🔄 SynthoraAI Integration**: Seamless integration with existing article curation pipeline

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     SynthoraAI Article Feed                      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Ingestion Pipeline                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Article      │  │ Content      │  │ Queue        │          │
│  │ Listener     │─▶│ Preprocessor │─▶│ Manager      │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NLP Processing Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Entity       │  │ Relationship │  │ Context      │          │
│  │ Extractor    │  │ Detector     │  │ Analyzer     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Graph Construction                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Entity       │  │ Relationship │  │ Graph        │          │
│  │ Resolver     │  │ Builder      │  │ Merger       │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Neo4j Graph Database                          │
│  • Nodes: Entities (Person, Org, Location, Event, Policy)       │
│  • Edges: Relationships (WORKS_FOR, LOCATED_IN, MENTIONS, etc)  │
│  • Properties: Attributes, confidence scores, timestamps         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API Layer                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ REST API     │  │ GraphQL API  │  │ WebSocket    │          │
│  │ (Express)    │  │ (Apollo)     │  │ (Real-time)  │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Client Applications                           │
│  • SynthoraAI Frontend  • Analytics Dashboard  • Mobile App     │
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** >= 18.x
- **Python** >= 3.11
- **Neo4j** >= 5.x (or use Docker)
- **MongoDB** (for caching and metadata)
- **Redis** (for queue management)
- **Docker** & **Docker Compose** (recommended)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/SynthoraAI/Knowledge-Graph-Builder.git
   cd Knowledge-Graph-Builder
   ```

2. **Install dependencies**
   ```bash
   # Install Node.js dependencies
   npm install

   # Install Python dependencies
   cd ml-models
   pip install -r requirements.txt
   cd ..
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start services with Docker**
   ```bash
   docker-compose up -d
   ```

5. **Run migrations**
   ```bash
   npm run migrate
   ```

6. **Start the application**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm run build
   npm start
   ```

The API will be available at `http://localhost:4000`

## 📚 Project Structure

```
Knowledge-Graph-Builder/
├── src/
│   ├── api/                    # API endpoints (REST & GraphQL)
│   │   ├── rest/              # Express REST API
│   │   ├── graphql/           # Apollo GraphQL server
│   │   └── websocket/         # WebSocket handlers
│   ├── services/              # Business logic
│   │   ├── ingestion/         # Article ingestion pipeline
│   │   ├── nlp/               # NLP processing services
│   │   ├── graph/             # Graph construction & queries
│   │   └── visualization/     # Graph visualization
│   ├── models/                # Data models
│   │   ├── neo4j/            # Neo4j graph models
│   │   ├── mongodb/          # MongoDB schemas
│   │   └── types/            # TypeScript types
│   ├── utils/                 # Utility functions
│   ├── config/                # Configuration files
│   └── index.ts              # Application entry point
├── ml-models/                 # Machine Learning models
│   ├── entity-extraction/     # Entity recognition models
│   ├── relationship-detection/ # Relationship extraction
│   ├── training/              # Training scripts
│   └── inference/             # Inference services
├── frontend/                  # Visualization frontend
│   ├── components/            # React components
│   ├── pages/                 # Next.js pages
│   └── lib/                   # Client utilities
├── tests/                     # Test suites
│   ├── unit/                  # Unit tests
│   ├── integration/           # Integration tests
│   └── e2e/                   # End-to-end tests
├── docs/                      # Documentation
│   ├── API.md                # API documentation
│   ├── MODELS.md             # ML models documentation
│   ├── DEPLOYMENT.md         # Deployment guide
│   └── INTEGRATION.md        # SynthoraAI integration guide
├── scripts/                   # Utility scripts
├── docker/                    # Docker configurations
├── .github/                   # GitHub Actions workflows
├── docker-compose.yml        # Docker Compose configuration
├── package.json              # Node.js dependencies
├── tsconfig.json             # TypeScript configuration
└── README.md                 # This file
```

## 🔧 Configuration

Create a `.env` file in the root directory:

```env
# Server Configuration
NODE_ENV=development
PORT=4000
API_VERSION=v1

# Neo4j Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your_password
NEO4J_DATABASE=synthoraai

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/kg-builder
MONGODB_DB=kg-builder

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# SynthoraAI Integration
SYNTHORAAI_API_URL=https://ai-content-curator-backend.vercel.app
SYNTHORAAI_API_KEY=your_api_key

# NLP Models
HUGGINGFACE_API_KEY=your_huggingface_key
OPENAI_API_KEY=your_openai_key
GOOGLE_AI_API_KEY=your_google_ai_key

# ML Model Paths
ENTITY_MODEL_PATH=./ml-models/entity-extraction/model
RELATION_MODEL_PATH=./ml-models/relationship-detection/model

# Queue Configuration
QUEUE_CONCURRENCY=5
QUEUE_RETRY_ATTEMPTS=3

# Security
JWT_SECRET=your_jwt_secret
API_RATE_LIMIT=100

# Logging
LOG_LEVEL=info
LOG_DIR=./logs

# Monitoring
PROMETHEUS_PORT=9090
GRAFANA_PORT=3001
```

## 🎯 Core Features

### 1. Entity Extraction

The system recognizes and extracts various entity types:

- **PERSON**: Government officials, politicians, public figures
- **ORGANIZATION**: Government agencies, companies, institutions
- **LOCATION**: Countries, states, cities, addresses
- **EVENT**: Meetings, conferences, incidents, elections
- **POLICY**: Laws, regulations, initiatives, programs
- **DATE**: Temporal references and time periods
- **TOPIC**: Subject matter, themes, categories

Example:
```typescript
const entities = await entityExtractor.extract(articleContent);
// Result:
// [
//   { text: "President Biden", type: "PERSON", confidence: 0.95 },
//   { text: "White House", type: "ORGANIZATION", confidence: 0.92 },
//   { text: "Infrastructure Bill", type: "POLICY", confidence: 0.89 }
// ]
```

### 2. Relationship Detection

Automatically identifies relationships between entities:

- **WORKS_FOR**: Employment relationships
- **LOCATED_IN**: Geographic relationships
- **MENTIONS**: Article mentions entity
- **RELATED_TO**: General associations
- **IMPLEMENTS**: Policy implementation
- **PARTICIPATES_IN**: Event participation
- **REGULATES**: Regulatory relationships
- **FUNDED_BY**: Financial relationships

Example:
```typescript
const relationships = await relationshipDetector.detect(entities, context);
// Result:
// [
//   {
//     source: "President Biden",
//     target: "Infrastructure Bill",
//     type: "IMPLEMENTS",
//     confidence: 0.87
//   }
// ]
```

### 3. Graph Querying

Powerful query capabilities:

```cypher
// Find all entities related to a specific person
MATCH (p:Person {name: "President Biden"})-[r]-(e)
RETURN p, r, e

// Discover indirect connections
MATCH path = shortestPath(
  (e1:Entity {name: "EPA"})-[*]-(e2:Entity {name: "Climate Change"})
)
RETURN path

// Find trending topics in the last 30 days
MATCH (a:Article)-[:MENTIONS]->(t:Topic)
WHERE a.publishedAt > datetime() - duration('P30D')
RETURN t.name, count(a) as mentions
ORDER BY mentions DESC
LIMIT 10
```

### 4. Visualization

Interactive graph visualization with:

- **Force-directed layouts** for natural clustering
- **Node filtering** by entity type, confidence, date range
- **Path highlighting** for relationship exploration
- **Zoom & pan** for large graphs
- **Search & focus** on specific entities
- **Export** to PNG, SVG, JSON

## 📡 API Reference

### REST API

#### Get Entity by ID
```http
GET /api/v1/entities/:id
```

#### Search Entities
```http
GET /api/v1/entities/search?q=Biden&type=PERSON&limit=10
```

#### Get Relationships
```http
GET /api/v1/relationships?source=:entityId&limit=20
```

#### Query Graph
```http
POST /api/v1/graph/query
Content-Type: application/json

{
  "cypher": "MATCH (n:Person) RETURN n LIMIT 10",
  "parameters": {}
}
```

#### Process Article
```http
POST /api/v1/articles/process
Content-Type: application/json

{
  "articleId": "64a1f2d3e4b5c6a7d8e9f0",
  "content": "Article content...",
  "metadata": { "source": "government" }
}
```

### GraphQL API

```graphql
query GetEntity($id: ID!) {
  entity(id: $id) {
    id
    name
    type
    confidence
    properties
    relationships {
      type
      target {
        id
        name
        type
      }
      confidence
    }
  }
}

query SearchEntities($query: String!, $type: EntityType, $limit: Int) {
  searchEntities(query: $query, type: $type, limit: $limit) {
    id
    name
    type
    confidence
    mentions
  }
}

mutation ProcessArticle($articleId: ID!, $content: String!) {
  processArticle(articleId: $articleId, content: $content) {
    success
    entities {
      id
      name
      type
    }
    relationships {
      source
      target
      type
    }
  }
}
```

## 🤖 Machine Learning Models

### Entity Extraction Model

Based on fine-tuned **BERT** (Bidirectional Encoder Representations from Transformers):

- **Model**: `bert-base-uncased` fine-tuned on government/news corpus
- **Training Data**: 100K+ annotated government articles
- **Accuracy**: 94.3% F1-score on test set
- **Inference Time**: ~50ms per article (GPU), ~200ms (CPU)

### Relationship Detection Model

Based on **GPT-3.5** with custom prompting:

- **Model**: OpenAI GPT-3.5-turbo with relationship extraction prompts
- **Fallback**: Rule-based system for common patterns
- **Accuracy**: 89.7% F1-score on relationship classification
- **Inference Time**: ~150ms per entity pair

### Training Your Own Models

```bash
cd ml-models

# Prepare training data
python scripts/prepare_dataset.py --input articles.json --output dataset/

# Train entity extraction model
python training/train_entity_model.py \
  --data dataset/entities \
  --output models/entity-extractor \
  --epochs 10 \
  --batch-size 32

# Train relationship detection model
python training/train_relation_model.py \
  --data dataset/relationships \
  --output models/relation-detector \
  --epochs 5

# Evaluate models
python scripts/evaluate.py --model models/entity-extractor
```

## 🔗 Integration with SynthoraAI

### Webhook Integration

The Knowledge-Graph-Builder can receive real-time updates from SynthoraAI:

```javascript
// In SynthoraAI backend, after saving article:
const webhookUrl = process.env.KG_BUILDER_WEBHOOK_URL;
await axios.post(webhookUrl, {
  event: 'article.created',
  articleId: article._id,
  content: article.content,
  metadata: {
    source: article.source,
    publishedAt: article.fetchedAt
  }
});
```

### Polling Integration

Alternatively, configure periodic polling:

```bash
# In Knowledge-Graph-Builder
npm run sync:synthoraai -- --interval 1h --source https://ai-content-curator-backend.vercel.app
```

### Frontend Integration

Add graph visualization to SynthoraAI frontend:

```jsx
import { KnowledgeGraphViewer } from '@kg-builder/react-components';

function ArticlePage({ articleId }) {
  return (
    <div>
      {/* Existing article content */}
      <KnowledgeGraphViewer
        articleId={articleId}
        apiUrl="https://kg-builder.yourapp.com"
        height={500}
      />
    </div>
  );
}
```

## 🐳 Docker Deployment

### Using Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Individual Service Deployment

```bash
# Build image
docker build -t kg-builder:latest .

# Run container
docker run -d \
  --name kg-builder \
  -p 4000:4000 \
  --env-file .env \
  kg-builder:latest
```

## 📊 Monitoring & Analytics

### Prometheus Metrics

The application exposes metrics at `/metrics`:

- `kg_articles_processed_total` - Total articles processed
- `kg_entities_extracted_total` - Total entities extracted
- `kg_relationships_created_total` - Total relationships created
- `kg_graph_query_duration_seconds` - Graph query latency
- `kg_ml_inference_duration_seconds` - ML model inference time

### Grafana Dashboard

Import the provided dashboard from `monitoring/grafana-dashboard.json`:

- Entity extraction trends
- Relationship type distribution
- Processing throughput
- API latency percentiles
- Error rates

## 🧪 Testing

```bash
# Run all tests
npm test

# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# End-to-end tests
npm run test:e2e

# Coverage report
npm run test:coverage

# Test ML models
cd ml-models
pytest tests/ -v
```

## 📈 Performance

### Benchmarks (on AWS m5.xlarge)

- **Entity Extraction**: 50-200 articles/minute (depending on article length)
- **Graph Construction**: 100-300 entities/second
- **Query Latency**: p50: 12ms, p95: 45ms, p99: 120ms
- **Throughput**: 500+ requests/second (with horizontal scaling)

### Optimization Tips

1. **Batch Processing**: Process multiple articles in parallel
2. **Caching**: Use Redis for frequently accessed entities
3. **Index Optimization**: Create Neo4j indexes on frequently queried properties
4. **Model Quantization**: Use quantized ML models for faster inference
5. **Horizontal Scaling**: Run multiple workers for article processing

## 🔐 Security

- **Authentication**: JWT-based authentication for API access
- **Rate Limiting**: Configurable rate limits per endpoint
- **Input Validation**: Strict validation of all inputs
- **SQL/Cypher Injection Prevention**: Parameterized queries only
- **CORS**: Configurable CORS policies
- **HTTPS**: TLS/SSL encryption in production
- **Secrets Management**: Environment variables and secret stores

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **SynthoraAI Team** - For the amazing article curation platform
- **Neo4j** - For the powerful graph database
- **Hugging Face** - For pre-trained NLP models
- **OpenAI** - For GPT models and APIs
- **Community Contributors** - For valuable feedback and contributions

## 📞 Contact

- **Project Lead**: David Nguyen - [LinkedIn](https://linkedin.com/in/davidnguyen) | [Email](mailto:hoangson091104@gmail.com)
- **Documentation**: [docs.synthoraai.com/knowledge-graph](https://docs.synthoraai.com/knowledge-graph)
- **Issues**: [GitHub Issues](https://github.com/SynthoraAI/Knowledge-Graph-Builder/issues)
- **Slack**: [#knowledge-graph](https://synthoraai.slack.com/channels/knowledge-graph)

## 🗺️ Roadmap

### Q1 2025
- ✅ Initial release with core features
- ✅ SynthoraAI integration
- ⏳ Advanced relationship types
- ⏳ Real-time graph updates

### Q2 2025
- ⏳ Multi-language support
- ⏳ Enhanced ML models (95%+ accuracy)
- ⏳ Mobile app for graph visualization
- ⏳ Graph-based recommendations

### Q3 2025
- ⏳ Temporal graph analysis
- ⏳ Predictive relationship detection
- ⏳ Graph neural networks
- ⏳ API v2 with improved performance

### Q4 2025
- ⏳ Enterprise features (SSO, RBAC)
- ⏳ Advanced analytics dashboard
- ⏳ GraphQL subscriptions
- ⏳ 10M+ entities support

---

**Made with ❤️ by the SynthoraAI Team**

🔝 [Back to Top](#-knowledge-graph-builder-for-synthoraai)
