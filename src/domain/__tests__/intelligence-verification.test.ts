import { describe, it, expect } from 'vitest';
import { buildIntelligenceVerificationReport } from '../intelligence-verification';

describe('IntelligenceVerificationReport', () => {
  it('returns VERIFIED when all dimensions score >= 70%', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'abc123' },
      { totalEvidenceTrails: 20, sessionsWithReviews: 18, totalSessions: 20 },
      { accuracyRate: 85, misleadingRate: 5, totalAudited: 40 },
      { persistenceRate: 90, volatilityRate: 10, consistencyRate: 85 },
      { integrityValid: true, hasBenchmark: true, completionRate: 80 },
    );
    expect(report.overallStatus).toBe('VERIFIED');
    expect(report.scorecard.dimensions.length).toBe(5);
    expect(report.summary).toContain('Intelligence verification passed');
  });

  it('returns PARTIALLY_VERIFIED when some dimensions are between 40-70%', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'abc' },
      { totalEvidenceTrails: 5, sessionsWithReviews: 3, totalSessions: 10 },
      { accuracyRate: 50, misleadingRate: 30, totalAudited: 10 },
      { persistenceRate: 60, volatilityRate: 40, consistencyRate: 55 },
      { integrityValid: true, hasBenchmark: true, completionRate: 60 },
    );
    expect(report.overallStatus).toBe('PARTIALLY_VERIFIED');
  });

  it('returns INSUFFICIENT_EVIDENCE when overall percentage < 40%', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: false, violationCount: 4, snapshotHash: 'bad' },
      { totalEvidenceTrails: 0, sessionsWithReviews: 0, totalSessions: 20 },
      { accuracyRate: 10, misleadingRate: 70, totalAudited: 10 },
      { persistenceRate: 15, volatilityRate: 85, consistencyRate: 10 },
      { integrityValid: false, hasBenchmark: true, completionRate: 10 },
    );
    expect(report.overallStatus).toBe('INSUFFICIENT_EVIDENCE');
  });

  it('includes all 5 scorecard dimensions', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'x' },
      { totalEvidenceTrails: 10, sessionsWithReviews: 10, totalSessions: 10 },
      { accuracyRate: 90, misleadingRate: 5, totalAudited: 20 },
      { persistenceRate: 95, volatilityRate: 5, consistencyRate: 90 },
      { integrityValid: true, hasBenchmark: true, completionRate: 85 },
    );
    const names = report.scorecard.dimensions.map((d) => d.name);
    expect(names).toContain('Replay Consistency');
    expect(names).toContain('Evidence Completeness');
    expect(names).toContain('Insight Accuracy');
    expect(names).toContain('Archetype Stability');
    expect(names).toContain('Benchmark Coverage');
  });

  it('each dimension has score, maxScore, percentage, status, and detail', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'x' },
      { totalEvidenceTrails: 10, sessionsWithReviews: 8, totalSessions: 10 },
      { accuracyRate: 80, misleadingRate: 10, totalAudited: 20 },
      { persistenceRate: 85, volatilityRate: 15, consistencyRate: 80 },
      { integrityValid: true, hasBenchmark: true, completionRate: 75 },
    );
    for (const dim of report.scorecard.dimensions) {
      expect(typeof dim.score).toBe('number');
      expect(typeof dim.maxScore).toBe('number');
      expect(typeof dim.percentage).toBe('number');
      expect(typeof dim.status).toBe('string');
      expect(typeof dim.detail).toBe('string');
      expect(dim.detail.length).toBeGreaterThan(0);
    }
  });

  it('handles no benchmark dataset gracefully', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'x' },
      { totalEvidenceTrails: 10, sessionsWithReviews: 10, totalSessions: 10 },
      { accuracyRate: 80, misleadingRate: 10, totalAudited: 20 },
      { persistenceRate: 85, volatilityRate: 15, consistencyRate: 80 },
      { integrityValid: false, hasBenchmark: false, completionRate: 0 },
    );
    const benchmarkDim = report.scorecard.dimensions.find((d) => d.name === 'Benchmark Coverage');
    expect(benchmarkDim?.status).toBe('INSUFFICIENT_EVIDENCE');
    expect(benchmarkDim?.detail).toContain('No benchmark dataset');
  });

  it('has a generatedAt timestamp', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'x' },
      { totalEvidenceTrails: 5, sessionsWithReviews: 4, totalSessions: 5 },
      { accuracyRate: 75, misleadingRate: 10, totalAudited: 10 },
      { persistenceRate: 80, volatilityRate: 20, consistencyRate: 75 },
      { integrityValid: true, hasBenchmark: true, completionRate: 70 },
    );
    expect(report.generatedAt).toBeDefined();
    expect(typeof report.generatedAt).toBe('string');
  });

  it('is deterministic — same input produces same status', () => {
    const input = {
      replay: { integityHealthy: true, violationCount: 0, snapshotHash: 'x' },
      evidence: { totalEvidenceTrails: 10, sessionsWithReviews: 10, totalSessions: 10 },
      accuracy: { accuracyRate: 85, misleadingRate: 5, totalAudited: 20 },
      stability: { persistenceRate: 90, volatilityRate: 10, consistencyRate: 85 },
      benchmark: { integrityValid: true, hasBenchmark: true, completionRate: 80 },
    };
    const r1 = buildIntelligenceVerificationReport(
      input.replay, input.evidence, input.accuracy, input.stability, input.benchmark,
    );
    const r2 = buildIntelligenceVerificationReport(
      input.replay, input.evidence, input.accuracy, input.stability, input.benchmark,
    );
    expect(r1.overallStatus).toBe(r2.overallStatus);
    expect(r1.scorecard.overallPercentage).toBe(r2.scorecard.overallPercentage);
  });

  it('scorecard calculates overall score correctly', () => {
    const report = buildIntelligenceVerificationReport(
      { integityHealthy: true, violationCount: 0, snapshotHash: 'x' },
      { totalEvidenceTrails: 10, sessionsWithReviews: 10, totalSessions: 10 },
      { accuracyRate: 85, misleadingRate: 5, totalAudited: 20 },  // VERIFIED → 100
      { persistenceRate: 90, volatilityRate: 10, consistencyRate: 85 },
      { integrityValid: true, hasBenchmark: true, completionRate: 80 },
    );
    // All 5 dimensions should be 100, so overallScore = 500
    expect(report.scorecard.overallScore).toBe(500);
    expect(report.scorecard.overallMaxScore).toBe(500);
    expect(report.scorecard.overallPercentage).toBe(100);
  });
});
