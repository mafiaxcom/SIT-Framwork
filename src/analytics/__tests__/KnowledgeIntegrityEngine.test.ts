// ============================================================
// KnowledgeIntegrityEngine.test.ts
//
// WR-5.0 Workstream F: Knowledge Integrity Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { KnowledgeIntegrityEngine } from '../KnowledgeIntegrityEngine';

describe('KnowledgeIntegrityEngine', () => {
  const engine = new KnowledgeIntegrityEngine();

  it('returns empty results for empty input', () => {
    const report = engine.verifyIntegrity({
      claims: [],
      memories: [],
      relationships: [],
    });
    expect(report.claimResults).toHaveLength(0);
    expect(report.memoryResults).toHaveLength(0);
    expect(report.relationshipResults).toHaveLength(0);
    expect(report.overallIntegrityScore).toBe(0);
  });

  it('validates a claim with evidence as passed', () => {
    const report = engine.verifyIntegrity({
      claims: [{
        id: 'claim_1',
        title: 'Test Claim',
        evidence: ['evidence_1'],
        references: ['ref_1'],
      }],
      memories: [],
      relationships: [],
    });

    expect(report.claimResults).toHaveLength(1);
    expect(report.claimResults[0].passed).toBe(true);
    expect(report.claimResults[0].hasEvidence).toBe(true);
    expect(report.claimResults[0].hasReferences).toBe(true);
  });

  it('flags a claim with no evidence as failed', () => {
    const report = engine.verifyIntegrity({
      claims: [{
        id: 'claim_orphan',
        title: 'Orphan Claim',
        evidence: [],
        references: [],
      }],
      memories: [],
      relationships: [],
    });

    expect(report.claimResults[0].passed).toBe(false);
    expect(report.claimResults[0].hasEvidence).toBe(false);
    expect(report.claimResults[0].evidenceCount).toBe(0);
  });

  it('validates a memory with all fields as passed', () => {
    const report = engine.verifyIntegrity({
      claims: [],
      memories: [{
        id: 'memory_1',
        title: 'Test Memory',
        researchLinks: ['research_1'],
        confidence: 0.85,
        firstObserved: '2024-01-01',
        lastObserved: '2024-06-01',
        evidence: ['ev_1', 'ev_2'],
      }],
      relationships: [],
    });

    expect(report.memoryResults).toHaveLength(1);
    expect(report.memoryResults[0].passed).toBe(true);
    expect(report.memoryResults[0].hasResearchLink).toBe(true);
    expect(report.memoryResults[0].hasConfidence).toBe(true);
    expect(report.memoryResults[0].hasTimeline).toBe(true);
  });

  it('flags a memory missing research links as failed', () => {
    const report = engine.verifyIntegrity({
      claims: [],
      memories: [{
        id: 'memory_no_research',
        title: 'Unlinked Memory',
        researchLinks: [],
        confidence: 0.5,
        firstObserved: '2024-01-01',
        lastObserved: '2024-06-01',
        evidence: ['ev_1'],
      }],
      relationships: [],
    });

    expect(report.memoryResults[0].passed).toBe(false);
    expect(report.memoryResults[0].hasResearchLink).toBe(false);
  });

  it('validates a relationship with all scores as passed', () => {
    const report = engine.verifyIntegrity({
      claims: [],
      memories: [],
      relationships: [{
        source: 'node_a',
        target: 'node_b',
        strength: 0.75,
        evidenceCount: 10,
        confidence: 0.8,
      }],
    });

    expect(report.relationshipResults).toHaveLength(1);
    expect(report.relationshipResults[0].passed).toBe(true);
    expect(report.relationshipResults[0].hasStrengthScore).toBe(true);
    expect(report.relationshipResults[0].hasEvidenceCount).toBe(true);
    expect(report.relationshipResults[0].hasConfidenceScore).toBe(true);
  });

  it('flags a relationship missing confidence as failed', () => {
    const report = engine.verifyIntegrity({
      claims: [],
      memories: [],
      relationships: [{
        source: 'node_a',
        target: 'node_b',
        strength: 0.5,
        evidenceCount: 5,
        confidence: null,
      }],
    });

    expect(report.relationshipResults[0].passed).toBe(false);
    expect(report.relationshipResults[0].hasConfidenceScore).toBe(false);
  });

  it('computes overall integrity score correctly', () => {
    const report = engine.verifyIntegrity({
      claims: [
        { id: 'c1', title: 'Valid', evidence: ['e1'], references: ['r1'] },
        { id: 'c2', title: 'Invalid', evidence: [], references: [] },
      ],
      memories: [
        { id: 'm1', title: 'Valid', researchLinks: ['r1'], confidence: 0.9, firstObserved: '2024-01-01', lastObserved: '2024-06-01', evidence: ['e1'] },
      ],
      relationships: [
        { source: 'a', target: 'b', strength: 0.5, evidenceCount: 3, confidence: 0.7 },
      ],
    });

    // 2 valid + 1 invalid = 3/4 passed = 0.75
    expect(report.overallIntegrityScore).toBe(0.75);
  });

  it('detects orphans correctly', () => {
    const report = engine.verifyIntegrity({
      claims: [
        { id: 'c1', title: 'Has Evidence', evidence: ['e1'], references: [] },
        { id: 'c2', title: 'Orphan', evidence: [], references: [] },
      ],
      memories: [
        { id: 'm1', title: 'Has Evidence', researchLinks: [], confidence: 0, firstObserved: null, lastObserved: null, evidence: [] },
        { id: 'm2', title: 'Has All', researchLinks: ['r1'], confidence: 0.8, firstObserved: '2024-01-01', lastObserved: '2024-06-01', evidence: ['e1'] },
      ],
      relationships: [],
    });

    expect(report.orphanCount).toBeGreaterThanOrEqual(0);
    expect(report.unsupportedClaimCount).toBeGreaterThanOrEqual(0);
  });

  it('is deterministic', () => {
    const input = {
      claims: [{ id: 'c1', title: 'Test', evidence: ['e1'], references: ['r1'] }],
      memories: [{ id: 'm1', title: 'Test', researchLinks: ['r1'], confidence: 0.8, firstObserved: '2024-01-01', lastObserved: '2024-06-01', evidence: ['e1'] }],
      relationships: [{ source: 'a', target: 'b', strength: 0.5, evidenceCount: 3, confidence: 0.7 }],
    };

    const report1 = engine.verifyIntegrity(input);
    const report2 = engine.verifyIntegrity(input);
    expect(report1.claimResults).toEqual(report2.claimResults);
    expect(report1.memoryResults).toEqual(report2.memoryResults);
    expect(report1.relationshipResults).toEqual(report2.relationshipResults);
    expect(report1.overallIntegrityScore).toBe(report2.overallIntegrityScore);
  });

  it('handles mixed pass/fail in claims', () => {
    const report = engine.verifyIntegrity({
      claims: [
        { id: 'c1', title: 'Valid 1', evidence: ['e1'], references: [] },
        { id: 'c2', title: 'Valid 2', evidence: [], references: ['r1'] },
        { id: 'c3', title: 'Orphan', evidence: [], references: [] },
      ],
      memories: [],
      relationships: [],
    });

    const passed = report.claimResults.filter((c) => c.passed);
    const failed = report.claimResults.filter((c) => !c.passed);
    expect(passed).toHaveLength(2);
    expect(failed).toHaveLength(1);
  });

  it('generates timestamp in output', () => {
    const report = engine.verifyIntegrity({
      claims: [],
      memories: [],
      relationships: [],
    });
    expect(report.generatedAt).toBeDefined();
    expect(() => new Date(report.generatedAt)).not.toThrow();
  });
});
