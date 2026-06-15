// ============================================================
// src/analytics/__tests__/FutureRoadmapEngine.test.ts
//
// WR-6.1 Workstream F: WR-7.0 Design Generator — tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { FutureRoadmapEngine } from '../FutureRoadmapEngine';
import type { RoadmapRecommendation } from '../FutureRoadmapEngine';

describe('FutureRoadmapEngine', () => {
  const engine = new FutureRoadmapEngine();

  it('returns a roadmap recommendation', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(result).toBeDefined();
    expect(result.result).toBeDefined();
    expect(['PROCEED_WR7', 'CONSOLIDATE_FIRST', 'PLATFORM_COMPLETE']).toContain(result.result);
  });

  it('recommends PROCEED_WR7 for high scores', () => {
    const result = engine.recommend(85, 90, 80, 75);
    expect(result.result).toBe('PROCEED_WR7');
  });

  it('recommends CONSOLIDATE_FIRST for low scores', () => {
    const result = engine.recommend(30, 25, 20, 15);
    expect(result.result).toBe('CONSOLIDATE_FIRST');
  });

  it('returns remaining gaps', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(Array.isArray(result.remainingGaps)).toBe(true);
    expect(result.remainingGaps.length).toBeGreaterThan(0);
  });

  it('gaps have area, description, severity, and relatedLayer', () => {
    const result = engine.recommend(80, 85, 75, 70);
    for (const gap of result.remainingGaps) {
      expect(gap.area).toBeTruthy();
      expect(gap.description).toBeTruthy();
      expect(['critical', 'major', 'minor', 'enhancement']).toContain(gap.severity);
      expect(gap.relatedLayer).toBeTruthy();
    }
  });

  it('returns duplicate functionality', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(Array.isArray(result.duplicateFunctionality)).toBe(true);
    expect(result.duplicateFunctionality.length).toBeGreaterThanOrEqual(0);
  });

  it('returns future opportunities', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(Array.isArray(result.futureOpportunities)).toBe(true);
    expect(result.futureOpportunities.length).toBeGreaterThan(0);
  });

  it('opportunities have area, impact, effort, and prerequisites', () => {
    const result = engine.recommend(80, 85, 75, 70);
    for (const opp of result.futureOpportunities) {
      expect(opp.area).toBeTruthy();
      expect(['high', 'medium', 'low']).toContain(opp.potentialImpact);
      expect(['small', 'medium', 'large']).toContain(opp.estimatedEffort);
      expect(Array.isArray(opp.prerequisiteLayers)).toBe(true);
    }
  });

  it('returns architectural risks', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(Array.isArray(result.architecturalRisks)).toBe(true);
    expect(result.architecturalRisks.length).toBeGreaterThan(0);
  });

  it('risks have area, description, severity, and mitigation', () => {
    const result = engine.recommend(80, 85, 75, 70);
    for (const risk of result.architecturalRisks) {
      expect(risk.area).toBeTruthy();
      expect(risk.description).toBeTruthy();
      expect(['critical', 'major', 'minor']).toContain(risk.severity);
      expect(risk.mitigationSuggestion).toBeTruthy();
    }
  });

  it('returns confidence score as 0-100', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(100);
  });

  it('returns a summary string', () => {
    const result = engine.recommend(80, 85, 75, 70);
    expect(typeof result.summary).toBe('string');
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it('is deterministic', () => {
    const result1 = engine.recommend(75, 80, 70, 65);
    const result2 = engine.recommend(75, 80, 70, 65);
    expect(result1.result).toBe(result2.result);
    expect(result1.confidence).toBe(result2.confidence);
    expect(result1.remainingGaps.length).toBe(result2.remainingGaps.length);
  });

  it('high confidence for consistent scores', () => {
    const result = engine.recommend(90, 90, 90, 90);
    expect(result.confidence).toBeGreaterThanOrEqual(70);
  });
});
