/**
 * Unit tests for Entity Extractor
 */

import { EntityExtractor, EntityType } from '../../src/services/nlp/entity-extractor';

describe('EntityExtractor', () => {
  let extractor: EntityExtractor;

  beforeAll(() => {
    extractor = new EntityExtractor();
  });

  describe('extract', () => {
    it('should extract person entities', async () => {
      const text = 'President Biden met with Senator Johnson yesterday.';
      const result = await extractor.extract(text, false);

      expect(result.entities.length).toBeGreaterThan(0);
      const personEntities = result.entities.filter((e) => e.type === EntityType.PERSON);
      expect(personEntities.length).toBeGreaterThan(0);
    });

    it('should extract organization entities', async () => {
      const text = 'The White House announced new policies yesterday.';
      const result = await extractor.extract(text, false);

      const orgEntities = result.entities.filter((e) => e.type === EntityType.ORGANIZATION);
      expect(orgEntities.length).toBeGreaterThan(0);
    });

    it('should extract location entities', async () => {
      const text = 'The conference will be held in Washington D.C.';
      const result = await extractor.extract(text, false);

      const locationEntities = result.entities.filter((e) => e.type === EntityType.LOCATION);
      expect(locationEntities.length).toBeGreaterThan(0);
    });

    it('should filter entities by confidence threshold', async () => {
      const text = 'John works at Microsoft in Seattle.';
      const result = await extractor.extract(text, false);

      result.entities.forEach((entity) => {
        expect(entity.confidence).toBeGreaterThanOrEqual(0.7);
      });
    });

    it('should handle empty text', async () => {
      const text = '';
      const result = await extractor.extract(text, false);

      expect(result.entities).toEqual([]);
    });

    it('should deduplicate similar entities', async () => {
      const text = 'Biden met with Biden to discuss Biden\'s policies.';
      const result = await extractor.extract(text, false);

      const bidenEntities = result.entities.filter((e) =>
        e.text.toLowerCase().includes('biden')
      );
      // Should be deduplicated to 1 or 2 entities max
      expect(bidenEntities.length).toBeLessThanOrEqual(2);
    });
  });

  describe('extractBatch', () => {
    it('should process multiple texts', async () => {
      const texts = [
        'President Biden announced new policies.',
        'The Senate approved the Infrastructure Bill.',
        'Mayor Johnson visited the White House.',
      ];

      const results = await extractor.extractBatch(texts, false);

      expect(results.length).toBe(3);
      results.forEach((result) => {
        expect(result.entities.length).toBeGreaterThan(0);
      });
    });
  });
});
