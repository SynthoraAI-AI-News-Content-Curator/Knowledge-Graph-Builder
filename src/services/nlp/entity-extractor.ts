/**
 * Entity Extraction Service
 * Extracts named entities from article content using NLP models
 */

import natural from 'natural';
import compromise from 'compromise';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import { metrics, timeOperation } from '../../utils/metrics';

export enum EntityType {
  PERSON = 'PERSON',
  ORGANIZATION = 'ORGANIZATION',
  LOCATION = 'LOCATION',
  EVENT = 'EVENT',
  POLICY = 'POLICY',
  DATE = 'DATE',
  TOPIC = 'TOPIC',
  MONEY = 'MONEY',
  LAW = 'LAW',
  POSITION = 'POSITION',
}

export interface Entity {
  text: string;
  type: EntityType;
  confidence: number;
  startOffset?: number;
  endOffset?: number;
  metadata?: Record<string, any>;
}

export interface ExtractionResult {
  entities: Entity[];
  processingTime: number;
}

export class EntityExtractor {
  private googleAI: GoogleGenerativeAI | null = null;
  private tokenizer: natural.WordTokenizer;

  constructor() {
    // Initialize Google AI if API key is available
    if (config.ai.googleAiApiKey) {
      this.googleAI = new GoogleGenerativeAI(config.ai.googleAiApiKey);
    }

    this.tokenizer = new natural.WordTokenizer();
  }

  /**
   * Extract entities from text using multiple approaches
   */
  public async extract(text: string, useAI: boolean = true): Promise<ExtractionResult> {
    const startTime = Date.now();

    try {
      // Use rule-based extraction as baseline
      const ruleBasedEntities = this.extractRuleBased(text);

      // Enhance with AI if enabled and API key available
      let entities = ruleBasedEntities;
      if (useAI && this.googleAI && config.features.enableMlInference) {
        const aiEntities = await timeOperation(
          metrics.mlInferenceDuration,
          { model: 'entity-extraction' },
          () => this.extractWithAI(text)
        );
        entities = this.mergeEntities(ruleBasedEntities, aiEntities);
      }

      // Filter by confidence threshold
      const filteredEntities = entities.filter(
        (e) => e.confidence >= config.models.entityConfidenceThreshold
      );

      // Deduplicate entities
      const dedupedEntities = this.deduplicateEntities(filteredEntities);

      // Track metrics
      dedupedEntities.forEach((entity) => {
        metrics.entitiesExtracted.inc({ type: entity.type });
      });

      const processingTime = Date.now() - startTime;

      logger.debug(`Extracted ${dedupedEntities.length} entities in ${processingTime}ms`);

      return {
        entities: dedupedEntities,
        processingTime,
      };
    } catch (error) {
      logger.error('Entity extraction failed:', error);
      metrics.errors.inc({ type: 'entity-extraction', operation: 'extract' });
      throw error;
    }
  }

  /**
   * Rule-based entity extraction using compromise and natural
   */
  private extractRuleBased(text: string): Entity[] {
    const entities: Entity[] = [];
    const doc = compromise(text);

    // Extract people
    doc.people().forEach((person: any) => {
      entities.push({
        text: person.text(),
        type: EntityType.PERSON,
        confidence: 0.85,
      });
    });

    // Extract organizations
    doc.organizations().forEach((org: any) => {
      entities.push({
        text: org.text(),
        type: EntityType.ORGANIZATION,
        confidence: 0.82,
      });
    });

    // Extract places/locations
    doc.places().forEach((place: any) => {
      entities.push({
        text: place.text(),
        type: EntityType.LOCATION,
        confidence: 0.8,
      });
    });

    // Extract dates
    doc.dates().forEach((date: any) => {
      entities.push({
        text: date.text(),
        type: EntityType.DATE,
        confidence: 0.9,
      });
    });

    // Extract money amounts
    doc.money().forEach((money: any) => {
      entities.push({
        text: money.text(),
        type: EntityType.MONEY,
        confidence: 0.88,
      });
    });

    // Extract topics using noun phrases
    doc.topics().forEach((topic: any) => {
      const topicText = topic.text();
      if (topicText.length > 3) {
        // Filter out very short topics
        entities.push({
          text: topicText,
          type: EntityType.TOPIC,
          confidence: 0.7,
        });
      }
    });

    // Extract government-specific entities using patterns
    const policyPatterns = [
      /\b([A-Z][a-zA-Z]+\s+){0,3}(Act|Bill|Law|Policy|Initiative|Program)\b/g,
      /\b(Executive Order|EO)\s+\d+/gi,
    ];

    policyPatterns.forEach((pattern) => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach((match) => {
          entities.push({
            text: match.trim(),
            type: EntityType.POLICY,
            confidence: 0.88,
          });
        });
      }
    });

    // Extract job titles/positions
    const positionPatterns = [
      /\b(President|Vice President|Senator|Representative|Governor|Mayor|Director|Secretary|Chief|Commissioner)\b/gi,
    ];

    positionPatterns.forEach((pattern) => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach((match) => {
          entities.push({
            text: match.trim(),
            type: EntityType.POSITION,
            confidence: 0.75,
          });
        });
      }
    });

    return entities;
  }

  /**
   * AI-powered entity extraction using Google Generative AI
   */
  private async extractWithAI(text: string): Promise<Entity[]> {
    if (!this.googleAI) {
      return [];
    }

    try {
      const model = this.googleAI.getGenerativeModel({ model: 'gemini-pro' });

      const prompt = `Extract named entities from the following text. For each entity, provide:
1. The exact text
2. The entity type (PERSON, ORGANIZATION, LOCATION, EVENT, POLICY, DATE, TOPIC, MONEY, LAW, or POSITION)
3. A confidence score between 0 and 1

Return the results as a JSON array of objects with fields: text, type, confidence.

Text:
${text.substring(0, 5000)}

Response (JSON only):`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const responseText = response.text();

      // Parse JSON response
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsedEntities = JSON.parse(jsonMatch[0]);
        return parsedEntities.map((e: any) => ({
          text: e.text,
          type: e.type as EntityType,
          confidence: e.confidence || 0.8,
        }));
      }

      return [];
    } catch (error) {
      logger.error('AI entity extraction failed:', error);
      return [];
    }
  }

  /**
   * Merge entities from multiple sources
   */
  private mergeEntities(entities1: Entity[], entities2: Entity[]): Entity[] {
    const merged = [...entities1];

    entities2.forEach((e2) => {
      const existing = merged.find(
        (e1) =>
          e1.text.toLowerCase() === e2.text.toLowerCase() &&
          (e1.type === e2.type || this.areTypesCompatible(e1.type, e2.type))
      );

      if (existing) {
        // Update confidence to max
        existing.confidence = Math.max(existing.confidence, e2.confidence);
      } else {
        merged.push(e2);
      }
    });

    return merged;
  }

  /**
   * Check if entity types are compatible (can be merged)
   */
  private areTypesCompatible(type1: EntityType, type2: EntityType): boolean {
    const compatiblePairs = [
      [EntityType.ORGANIZATION, EntityType.LOCATION],
      [EntityType.PERSON, EntityType.POSITION],
    ];

    return compatiblePairs.some(
      ([t1, t2]) =>
        (type1 === t1 && type2 === t2) || (type1 === t2 && type2 === t1)
    );
  }

  /**
   * Deduplicate entities based on text similarity
   */
  private deduplicateEntities(entities: Entity[]): Entity[] {
    const deduplicated: Entity[] = [];

    entities.forEach((entity) => {
      const similar = deduplicated.find(
        (e) =>
          e.type === entity.type &&
          this.calculateSimilarity(e.text, entity.text) > 0.8
      );

      if (similar) {
        // Keep the one with higher confidence
        if (entity.confidence > similar.confidence) {
          const index = deduplicated.indexOf(similar);
          deduplicated[index] = entity;
        }
      } else {
        deduplicated.push(entity);
      }
    });

    return deduplicated;
  }

  /**
   * Calculate text similarity using Levenshtein distance
   */
  private calculateSimilarity(text1: string, text2: string): number {
    const distance = natural.LevenshteinDistance(
      text1.toLowerCase(),
      text2.toLowerCase()
    );
    const maxLength = Math.max(text1.length, text2.length);
    return 1 - distance / maxLength;
  }

  /**
   * Batch extract entities from multiple texts
   */
  public async extractBatch(
    texts: string[],
    useAI: boolean = true
  ): Promise<ExtractionResult[]> {
    const batchSize = config.models.batchSize;
    const results: ExtractionResult[] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map((text) => this.extract(text, useAI))
      );
      results.push(...batchResults);
    }

    return results;
  }
}

export default EntityExtractor;
