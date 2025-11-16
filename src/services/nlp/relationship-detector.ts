/**
 * Relationship Detection Service
 * Detects and classifies relationships between entities using NLP and AI
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import natural from 'natural';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import { metrics, timeOperation } from '../../utils/metrics';
import { Entity, EntityType } from './entity-extractor';

export enum RelationshipType {
  WORKS_FOR = 'WORKS_FOR',
  LOCATED_IN = 'LOCATED_IN',
  MENTIONS = 'MENTIONS',
  RELATED_TO = 'RELATED_TO',
  IMPLEMENTS = 'IMPLEMENTS',
  PARTICIPATES_IN = 'PARTICIPATES_IN',
  REGULATES = 'REGULATES',
  FUNDED_BY = 'FUNDED_BY',
  COLLABORATES_WITH = 'COLLABORATES_WITH',
  REPORTS_TO = 'REPORTS_TO',
  OWNS = 'OWNS',
  PART_OF = 'PART_OF',
  SUPPORTS = 'SUPPORTS',
  OPPOSES = 'OPPOSES',
  SUCCEEDS = 'SUCCEEDS',
  PRECEDES = 'PRECEDES',
}

export interface Relationship {
  source: string; // Entity text
  target: string; // Entity text
  type: RelationshipType;
  confidence: number;
  evidence?: string; // Supporting text
  metadata?: Record<string, any>;
}

export interface DetectionResult {
  relationships: Relationship[];
  processingTime: number;
}

export class RelationshipDetector {
  private googleAI: GoogleGenerativeAI | null = null;
  private sentenceTokenizer: natural.SentenceTokenizer;

  constructor() {
    if (config.ai.googleAiApiKey) {
      this.googleAI = new GoogleGenerativeAI(config.ai.googleAiApiKey);
    }
    this.sentenceTokenizer = new natural.SentenceTokenizer();
  }

  /**
   * Detect relationships between entities in text
   */
  public async detect(
    text: string,
    entities: Entity[],
    useAI: boolean = true
  ): Promise<DetectionResult> {
    const startTime = Date.now();

    try {
      // Rule-based detection
      const ruleBasedRelationships = this.detectRuleBased(text, entities);

      // Pattern-based detection
      const patternRelationships = this.detectWithPatterns(text, entities);

      // AI-powered detection if enabled
      let relationships = [...ruleBasedRelationships, ...patternRelationships];

      if (useAI && this.googleAI && config.features.enableMlInference) {
        const aiRelationships = await timeOperation(
          metrics.mlInferenceDuration,
          { model: 'relationship-detection' },
          () => this.detectWithAI(text, entities)
        );
        relationships = [...relationships, ...aiRelationships];
      }

      // Filter by confidence threshold
      const filteredRelationships = relationships.filter(
        (r) => r.confidence >= config.models.relationConfidenceThreshold
      );

      // Deduplicate relationships
      const dedupedRelationships = this.deduplicateRelationships(filteredRelationships);

      // Track metrics
      dedupedRelationships.forEach((rel) => {
        metrics.relationshipsCreated.inc({ type: rel.type });
      });

      const processingTime = Date.now() - startTime;

      logger.debug(
        `Detected ${dedupedRelationships.length} relationships in ${processingTime}ms`
      );

      return {
        relationships: dedupedRelationships,
        processingTime,
      };
    } catch (error) {
      logger.error('Relationship detection failed:', error);
      metrics.errors.inc({ type: 'relationship-detection', operation: 'detect' });
      throw error;
    }
  }

  /**
   * Rule-based relationship detection
   */
  private detectRuleBased(text: string, entities: Entity[]): Relationship[] {
    const relationships: Relationship[] = [];
    const sentences = this.sentenceTokenizer.tokenize(text);

    // Find entities that co-occur in the same sentence
    sentences.forEach((sentence) => {
      const entitiesInSentence = entities.filter((e) =>
        sentence.toLowerCase().includes(e.text.toLowerCase())
      );

      // Create relationships between co-occurring entities
      for (let i = 0; i < entitiesInSentence.length; i++) {
        for (let j = i + 1; j < entitiesInSentence.length; j++) {
          const entity1 = entitiesInSentence[i];
          const entity2 = entitiesInSentence[j];

          const relType = this.inferRelationshipType(entity1, entity2, sentence);

          if (relType) {
            relationships.push({
              source: entity1.text,
              target: entity2.text,
              type: relType,
              confidence: 0.75,
              evidence: sentence,
            });
          }
        }
      }
    });

    return relationships;
  }

  /**
   * Pattern-based relationship detection using regex patterns
   */
  private detectWithPatterns(text: string, entities: Entity[]): Relationship[] {
    const relationships: Relationship[] = [];

    // Define relationship patterns
    const patterns: {
      regex: RegExp;
      type: RelationshipType;
      sourceGroup: number;
      targetGroup: number;
      confidence: number;
    }[] = [
      // WORKS_FOR patterns
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+works?\s+(?:for|at)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
        type: RelationshipType.WORKS_FOR,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.9,
      },
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),?\s+(?:a|the)?\s*(?:CEO|Director|President|VP|Manager)\s+of\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
        type: RelationshipType.WORKS_FOR,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.92,
      },

      // LOCATED_IN patterns
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:is\s+)?(?:located|based|headquartered)\s+in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
        type: RelationshipType.LOCATED_IN,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.88,
      },

      // IMPLEMENTS patterns
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:implements?|implements?ing|enacted?|passed?)\s+(?:the\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s+Act|\s+Bill|\s+Policy))/gi,
        type: RelationshipType.IMPLEMENTS,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.85,
      },

      // FUNDED_BY patterns
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:is\s+)?funded\s+by\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
        type: RelationshipType.FUNDED_BY,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.87,
      },

      // COLLABORATES_WITH patterns
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:collaborates?|partners?|works?)\s+with\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
        type: RelationshipType.COLLABORATES_WITH,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.83,
      },

      // REGULATES patterns
      {
        regex: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:regulates?|oversees?|governs?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
        type: RelationshipType.REGULATES,
        sourceGroup: 1,
        targetGroup: 2,
        confidence: 0.86,
      },
    ];

    // Apply patterns
    patterns.forEach(({ regex, type, sourceGroup, targetGroup, confidence }) => {
      let match;
      while ((match = regex.exec(text)) !== null) {
        const source = match[sourceGroup]?.trim();
        const target = match[targetGroup]?.trim();

        if (source && target && source !== target) {
          // Verify that source and target are actual entities
          const sourceEntity = entities.find(
            (e) => e.text.toLowerCase() === source.toLowerCase()
          );
          const targetEntity = entities.find(
            (e) => e.text.toLowerCase() === target.toLowerCase()
          );

          if (sourceEntity && targetEntity) {
            relationships.push({
              source: sourceEntity.text,
              target: targetEntity.text,
              type,
              confidence,
              evidence: match[0],
            });
          }
        }
      }
    });

    return relationships;
  }

  /**
   * AI-powered relationship detection using Google Generative AI
   */
  private async detectWithAI(text: string, entities: Entity[]): Promise<Relationship[]> {
    if (!this.googleAI || entities.length === 0) {
      return [];
    }

    try {
      const model = this.googleAI.getGenerativeModel({ model: 'gemini-pro' });

      const entityList = entities.map((e) => `- ${e.text} (${e.type})`).join('\n');

      const prompt = `Analyze the following text and identify relationships between the given entities.

Entities:
${entityList}

For each relationship you find, provide:
1. source: The source entity text
2. target: The target entity text
3. type: One of: WORKS_FOR, LOCATED_IN, MENTIONS, RELATED_TO, IMPLEMENTS, PARTICIPATES_IN, REGULATES, FUNDED_BY, COLLABORATES_WITH, REPORTS_TO, OWNS, PART_OF, SUPPORTS, OPPOSES, SUCCEEDS, PRECEDES
4. confidence: A score between 0 and 1
5. evidence: A brief quote from the text supporting this relationship

Return the results as a JSON array of objects.

Text:
${text.substring(0, 4000)}

Response (JSON only):`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const responseText = response.text();

      // Parse JSON response
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsedRelationships = JSON.parse(jsonMatch[0]);
        return parsedRelationships.map((r: any) => ({
          source: r.source,
          target: r.target,
          type: r.type as RelationshipType,
          confidence: r.confidence || 0.8,
          evidence: r.evidence,
        }));
      }

      return [];
    } catch (error) {
      logger.error('AI relationship detection failed:', error);
      return [];
    }
  }

  /**
   * Infer relationship type based on entity types and context
   */
  private inferRelationshipType(
    entity1: Entity,
    entity2: Entity,
    context: string
  ): RelationshipType | null {
    const contextLower = context.toLowerCase();

    // Person + Organization
    if (entity1.type === EntityType.PERSON && entity2.type === EntityType.ORGANIZATION) {
      if (
        contextLower.includes('works') ||
        contextLower.includes('employed') ||
        contextLower.includes('employee')
      ) {
        return RelationshipType.WORKS_FOR;
      }
      if (contextLower.includes('leads') || contextLower.includes('heads')) {
        return RelationshipType.WORKS_FOR;
      }
    }

    // Organization + Location
    if (
      entity1.type === EntityType.ORGANIZATION &&
      entity2.type === EntityType.LOCATION
    ) {
      if (
        contextLower.includes('located') ||
        contextLower.includes('based') ||
        contextLower.includes('headquartered')
      ) {
        return RelationshipType.LOCATED_IN;
      }
    }

    // Person/Organization + Policy
    if (
      [EntityType.PERSON, EntityType.ORGANIZATION].includes(entity1.type) &&
      entity2.type === EntityType.POLICY
    ) {
      if (
        contextLower.includes('implements') ||
        contextLower.includes('enforces') ||
        contextLower.includes('enacts')
      ) {
        return RelationshipType.IMPLEMENTS;
      }
      if (contextLower.includes('supports')) {
        return RelationshipType.SUPPORTS;
      }
      if (contextLower.includes('opposes') || contextLower.includes('against')) {
        return RelationshipType.OPPOSES;
      }
    }

    // Person/Organization + Event
    if (
      [EntityType.PERSON, EntityType.ORGANIZATION].includes(entity1.type) &&
      entity2.type === EntityType.EVENT
    ) {
      if (
        contextLower.includes('participates') ||
        contextLower.includes('attended') ||
        contextLower.includes('spoke at')
      ) {
        return RelationshipType.PARTICIPATES_IN;
      }
    }

    // Organization + Organization
    if (
      entity1.type === EntityType.ORGANIZATION &&
      entity2.type === EntityType.ORGANIZATION
    ) {
      if (
        contextLower.includes('collaborates') ||
        contextLower.includes('partners') ||
        contextLower.includes('cooperation')
      ) {
        return RelationshipType.COLLABORATES_WITH;
      }
      if (contextLower.includes('regulates') || contextLower.includes('oversees')) {
        return RelationshipType.REGULATES;
      }
      if (contextLower.includes('owns') || contextLower.includes('acquired')) {
        return RelationshipType.OWNS;
      }
      if (contextLower.includes('part of') || contextLower.includes('subsidiary')) {
        return RelationshipType.PART_OF;
      }
    }

    // Default: entities mentioned together are related
    return RelationshipType.RELATED_TO;
  }

  /**
   * Deduplicate relationships
   */
  private deduplicateRelationships(relationships: Relationship[]): Relationship[] {
    const deduplicated: Relationship[] = [];

    relationships.forEach((rel) => {
      const existing = deduplicated.find(
        (r) =>
          r.source.toLowerCase() === rel.source.toLowerCase() &&
          r.target.toLowerCase() === rel.target.toLowerCase() &&
          (r.type === rel.type || r.type === RelationshipType.RELATED_TO)
      );

      if (existing) {
        // Keep the one with higher confidence and more specific type
        if (
          rel.confidence > existing.confidence ||
          (rel.type !== RelationshipType.RELATED_TO &&
            existing.type === RelationshipType.RELATED_TO)
        ) {
          const index = deduplicated.indexOf(existing);
          deduplicated[index] = rel;
        }
      } else {
        deduplicated.push(rel);
      }
    });

    return deduplicated;
  }

  /**
   * Batch detect relationships from multiple texts
   */
  public async detectBatch(
    texts: Array<{ text: string; entities: Entity[] }>,
    useAI: boolean = true
  ): Promise<DetectionResult[]> {
    const batchSize = config.models.batchSize;
    const results: DetectionResult[] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map((item) => this.detect(item.text, item.entities, useAI))
      );
      results.push(...batchResults);
    }

    return results;
  }
}

export default RelationshipDetector;
