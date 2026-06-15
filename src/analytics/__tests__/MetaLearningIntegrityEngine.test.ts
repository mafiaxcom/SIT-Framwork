// ============================================================
// MetaLearningIntegrityEngine.test.ts
//
// WR-6.0 Workstream F: Meta-Learning Integrity Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { MetaLearningIntegrityEngine } from '../MetaLearningIntegrityEngine';
import type {
  LearningClaim,
  MemoryEvolutionRecord,
  ReproducibilityRecord,
  ConflictEvidenceLink,
} from '../MetaLearningIntegrityEngine';

describe('MetaLearningIntegrityEngine', () => {
  const engine = new MetaLearningIntegrityEngine();

  it('returns zero integrity score for empty inputs', () => {
    const report = engine.verifyIntegrity([], [], [], []);
    expect(report.overallIntegrityScore).toBe(0);
    expect(report.unsupportedLearningCount).toBe(0);
    expect(report.traceabilityGaps).toBe(0);
    expect(report.reproducibilityAssessment).toBe('fail');
    expect(report.generatedAt).toBeDefined();
  });

  it('flags supported learning claim as passing', () => {
    const claims: LearningClaim[] = [
      { id: 'c1', title: 'Supported Claim', evidenceCount: 3, hasSessionReferences: true, hasMetric: true },
    ];
    const report = engine.verifyIntegrity(claims, [], [], []);
    expect(report.learningClaimResults).toHaveLength(1);
    expect(report.unsupportedLearningCount).toBe(0);
  });

  it('flags unsupported learning claim (zero evidence)', () => {
    const claims: LearningClaim[] = [
      { id: 'c1', title: 'Unsupported Claim', evidenceCount: 0, hasSessionReferences: false, hasMetric: false },
    ];
    const report = engine.verifyIntegrity(claims, [], [], []);
    expect(report.unsupportedLearningCount).toBe(1);
  });

  it('marks traceable memory evolution as passing', () => {
    const records: MemoryEvolutionRecord[] = [
      { id: 'm1', title: 'Traceable Memory', stateChanges: 3, hasTimestamps: true, isTraceable: false },
    ];
    const report = engine.verifyIntegrity([], records, [], []);
    expect(report.memoryEvolutionResults).toHaveLength(1);
    expect(report.memoryEvolutionResults[0].isTraceable).toBe(true);
    expect(report.traceabilityGaps).toBe(0);
  });

  it('marks non-traceable memory evolution as gap', () => {
    const records: MemoryEvolutionRecord[] = [
      { id: 'm1', title: 'Non-Traceable', stateChanges: 3, hasTimestamps: false, isTraceable: false },
    ];
    const report = engine.verifyIntegrity([], records, [], []);
    expect(report.memoryEvolutionResults[0].isTraceable).toBe(false);
    expect(report.traceabilityGaps).toBe(1);
  });

  it('marks reproducible result as passing', () => {
    const reproducibility: ReproducibilityRecord[] = [
      { inputDataId: 'r1', isReproducible: false, runCount: 3, variance: 0.01 },
    ];
    const report = engine.verifyIntegrity([], [], reproducibility, []);
    expect(report.reproducibilityResults[0].isReproducible).toBe(true);
  });

  it('marks non-reproducible result as failing', () => {
    const reproducibility: ReproducibilityRecord[] = [
      { inputDataId: 'r1', isReproducible: false, runCount: 1, variance: 0.5 },
    ];
    const report = engine.verifyIntegrity([], [], reproducibility, []);
    expect(report.reproducibilityResults[0].isReproducible).toBe(false);
  });

  it('validates conflict with evidence passes', () => {
    const links: ConflictEvidenceLink[] = [
      { conflictId: 'x1', hasSessionReferences: true, sessionReferenceCount: 3, hasSeverity: true },
    ];
    const report = engine.verifyIntegrity([], [], [], links);
    expect(report.conflictEvidenceResults[0].hasSessionReferences).toBe(true);
    expect(report.conflictEvidenceResults[0].hasSeverity).toBe(true);
  });

  it('assesses reproducibility as pass when all pass', () => {
    const reproducibility: ReproducibilityRecord[] = [
      { inputDataId: 'r1', isReproducible: false, runCount: 3, variance: 0.01 },
      { inputDataId: 'r2', isReproducible: false, runCount: 5, variance: 0.05 },
    ];
    const report = engine.verifyIntegrity([], [], reproducibility, []);
    expect(report.reproducibilityAssessment).toBe('pass');
  });

  it('assesses reproducibility as partial when half pass', () => {
    const reproducibility: ReproducibilityRecord[] = [
      { inputDataId: 'r1', isReproducible: false, runCount: 3, variance: 0.01 },
      { inputDataId: 'r2', isReproducible: false, runCount: 1, variance: 0.5 },
    ];
    const report = engine.verifyIntegrity([], [], reproducibility, []);
    expect(report.reproducibilityAssessment).toBe('partial');
  });

  it('assesses reproducibility as fail when none pass', () => {
    const reproducibility: ReproducibilityRecord[] = [
      { inputDataId: 'r1', isReproducible: false, runCount: 1, variance: 0.5 },
      { inputDataId: 'r2', isReproducible: false, runCount: 1, variance: 0.3 },
    ];
    const report = engine.verifyIntegrity([], [], reproducibility, []);
    expect(report.reproducibilityAssessment).toBe('fail');
  });

  it('computes overall integrity score correctly', () => {
    const claims: LearningClaim[] = [
      { id: 'c1', title: 'Supported', evidenceCount: 3, hasSessionReferences: true, hasMetric: true },
    ];
    const records: MemoryEvolutionRecord[] = [
      { id: 'm1', title: 'Traceable', stateChanges: 3, hasTimestamps: true, isTraceable: false },
    ];
    const reproducibility: ReproducibilityRecord[] = [
      { inputDataId: 'r1', isReproducible: false, runCount: 3, variance: 0.01 },
    ];
    const links: ConflictEvidenceLink[] = [
      { conflictId: 'x1', hasSessionReferences: true, sessionReferenceCount: 3, hasSeverity: true },
    ];
    const report = engine.verifyIntegrity(claims, records, reproducibility, links);
    expect(report.overallIntegrityScore).toBeGreaterThan(0);
    expect(report.overallIntegrityScore).toBeLessThanOrEqual(1);
  });

  it('is deterministic', () => {
    const claims: LearningClaim[] = [
      { id: 'c1', title: 'Test', evidenceCount: 2, hasSessionReferences: true, hasMetric: false },
    ];
    const report1 = engine.verifyIntegrity(claims, [], [], []);
    const report2 = engine.verifyIntegrity(claims, [], [], []);
    expect(report1.overallIntegrityScore).toBe(report2.overallIntegrityScore);
    expect(report1.learningClaimResults).toEqual(report2.learningClaimResults);
  });

  it('handles mixed claim qualities', () => {
    const claims: LearningClaim[] = [
      { id: 'c1', title: 'Fully Supported', evidenceCount: 5, hasSessionReferences: true, hasMetric: true },
      { id: 'c2', title: 'Partially Supported', evidenceCount: 2, hasSessionReferences: true, hasMetric: false },
      { id: 'c3', title: 'Unsupported', evidenceCount: 0, hasSessionReferences: false, hasMetric: false },
    ];
    const report = engine.verifyIntegrity(claims, [], [], []);
    expect(report.unsupportedLearningCount).toBe(1);
    expect(report.overallIntegrityScore).toBeGreaterThan(0);
  });
});
