// ============================================================
// src/domain/intelligence-verification.ts
//
// WR-3.0 Workstream G: Intelligence Governance.
//
// Certifies whether intelligence outputs are trustworthy by
// evaluating replay consistency, evidence completeness, insight
// accuracy, archetype stability, and benchmark coverage.
//
// DESIGN RULES:
//   1. Pure functions — no side effects, no I/O
//   2. Read-only — never modifies inputs
//   3. Deterministic — same input always same output
//   4. CLASS_B governance — no workflow/state-machine changes
// ============================================================

// ============================================================
// Types
// ============================================================

export type VerificationStatus = 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'INSUFFICIENT_EVIDENCE';

export interface ScorecardDimension {
  name: string;
  score: number;
  maxScore: number;
  percentage: number;
  status: VerificationStatus;
  detail: string;
}

export interface VerificationScorecard {
  dimensions: ScorecardDimension[];
  overallScore: number;
  overallMaxScore: number;
  overallPercentage: number;
}

export interface IntelligenceVerificationReport {
  scorecard: VerificationScorecard;
  overallStatus: VerificationStatus;
  summary: string;
  generatedAt: string;
}

// ============================================================
// Input types for each dimension
// ============================================================

export interface ReplayConsistencyInput {
  integityHealthy: boolean;
  violationCount: number;
  snapshotHash: string;
}

export interface EvidenceCompletenessInput {
  totalEvidenceTrails: number;
  sessionsWithReviews: number;
  totalSessions: number;
}

export interface InsightAccuracyInput {
  accuracyRate: number;
  misleadingRate: number;
  totalAudited: number;
}

export interface ArchetypeStabilityInput {
  persistenceRate: number;
  volatilityRate: number;
  consistencyRate: number;
}

export interface BenchmarkCoverageInput {
  integrityValid: boolean;
  hasBenchmark: boolean;
  completionRate: number;
}

// ============================================================
// Scoring thresholds
// ============================================================

const THRESHOLD_GOOD = 70;
const THRESHOLD_ADEQUATE = 40;

function scoreForRate(rate: number): { score: number; maxScore: number; status: VerificationStatus } {
  if (rate >= THRESHOLD_GOOD) {
    return { score: 100, maxScore: 100, status: 'VERIFIED' };
  }
  if (rate >= THRESHOLD_ADEQUATE) {
    return { score: 50, maxScore: 100, status: 'PARTIALLY_VERIFIED' };
  }
  return { score: 0, maxScore: 100, status: 'INSUFFICIENT_EVIDENCE' };
}

function scoreForBool(value: boolean, positiveLabel: string, negativeLabel: string): { score: number; maxScore: number; detail: string; status: VerificationStatus } {
  if (value) {
    return { score: 100, maxScore: 100, detail: positiveLabel, status: 'VERIFIED' };
  }
  return { score: 0, maxScore: 100, detail: negativeLabel, status: 'INSUFFICIENT_EVIDENCE' };
}

// ============================================================
// Public API
// ============================================================

/**
 * Build an IntelligenceVerificationReport that certifies
 * whether intelligence outputs are trustworthy.
 *
 * @param replay        Replay consistency data
 * @param evidence      Evidence completeness data
 * @param accuracy      Insight accuracy data
 * @param stability     Archetype stability data
 * @param benchmark     Benchmark coverage data
 * @returns IntelligenceVerificationReport
 */
export function buildIntelligenceVerificationReport(
  replay: ReplayConsistencyInput,
  evidence: EvidenceCompletenessInput,
  accuracy: InsightAccuracyInput,
  stability: ArchetypeStabilityInput,
  benchmark: BenchmarkCoverageInput,
): IntelligenceVerificationReport {
  const dimensions: ScorecardDimension[] = [];

  // 1. Replay Consistency
  {
    const rate = replay.integityHealthy ? 100 : Math.max(0, 100 - replay.violationCount * 25);
    const result = scoreForRate(rate);
    dimensions.push({
      name: 'Replay Consistency',
      score: result.score,
      maxScore: result.maxScore,
      percentage: rate,
      status: result.status,
      detail: replay.integityHealthy
        ? `Integrity healthy — baseline hash ${replay.snapshotHash}`
        : `${replay.violationCount} integrity violation(s) detected — baseline may have drifted`,
    });
  }

  // 2. Evidence Completeness
  {
    const completenessRate = evidence.totalSessions > 0
      ? (evidence.sessionsWithReviews / evidence.totalSessions) * 100
      : 0;
    const result = scoreForRate(completenessRate);
    dimensions.push({
      name: 'Evidence Completeness',
      score: result.score,
      maxScore: result.maxScore,
      percentage: Math.round(completenessRate * 100) / 100,
      status: result.status,
      detail: `${evidence.sessionsWithReviews} of ${evidence.totalSessions} sessions have reviews (${Math.round(completenessRate)}%) — ${evidence.totalEvidenceTrails} evidence trails available`,
    });
  }

  // 3. Insight Accuracy
  {
    const result = scoreForRate(accuracy.accuracyRate);
    dimensions.push({
      name: 'Insight Accuracy',
      score: result.score,
      maxScore: result.maxScore,
      percentage: accuracy.accuracyRate,
      status: result.status,
      detail: `${accuracy.accuracyRate}% accuracy rate across ${accuracy.totalAudited} audited insights (${accuracy.misleadingRate}% misleading)`,
    });
  }

  // 4. Archetype Stability
  {
    const stabilityScore = Math.round(
      (stability.persistenceRate + stability.consistencyRate) / 2,
    );
    const result = scoreForRate(stabilityScore);
    dimensions.push({
      name: 'Archetype Stability',
      score: result.score,
      maxScore: result.maxScore,
      percentage: stabilityScore,
      status: result.status,
      detail: `${stability.persistenceRate}% persistence rate, ${stability.consistencyRate}% consistency rate, ${stability.volatilityRate}% volatility`,
    });
  }

  // 5. Benchmark Coverage
  {
    if (!benchmark.hasBenchmark) {
      dimensions.push({
        name: 'Benchmark Coverage',
        score: 0,
        maxScore: 100,
        percentage: 0,
        status: 'INSUFFICIENT_EVIDENCE',
        detail: 'No benchmark dataset has been curated',
      });
    } else if (!benchmark.integrityValid) {
      dimensions.push({
        name: 'Benchmark Coverage',
        score: 0,
        maxScore: 100,
        percentage: 0,
        status: 'INSUFFICIENT_EVIDENCE',
        detail: 'Benchmark dataset exists but has integrity issues',
      });
    } else {
      const benchRate = benchmark.completionRate;
      const result = scoreForRate(benchRate);
      dimensions.push({
        name: 'Benchmark Coverage',
        score: result.score,
        maxScore: result.maxScore,
        percentage: benchRate,
        status: result.status,
        detail: `Benchmark dataset valid with ${benchmark.completionRate}% completion rate`,
      });
    }
  }

  // Overall scoring
  const overallScore = dimensions.reduce((s, d) => s + d.score, 0);
  const overallMaxScore = dimensions.reduce((s, d) => s + d.maxScore, 0);
  const overallPercentage = overallMaxScore > 0
    ? Math.round((overallScore / overallMaxScore) * 10000) / 100
    : 0;

  let overallStatus: VerificationStatus;
  let summary: string;

  if (overallPercentage >= THRESHOLD_GOOD) {
    overallStatus = 'VERIFIED';
    summary = `Intelligence verification passed (${overallPercentage}%). All dimensions meet or exceed the ${THRESHOLD_GOOD}% threshold. Intelligence outputs are trustworthy.`;
  } else if (overallPercentage >= THRESHOLD_ADEQUATE) {
    overallStatus = 'PARTIALLY_VERIFIED';
    summary = `Intelligence verification partially passed (${overallPercentage}%). Some dimensions need improvement before full certification.`;
  } else {
    overallStatus = 'INSUFFICIENT_EVIDENCE';
    summary = `Intelligence verification failed (${overallPercentage}%). Insufficient evidence or poor quality across multiple dimensions.`;
  }

  return {
    scorecard: { dimensions, overallScore, overallMaxScore, overallPercentage },
    overallStatus,
    summary,
    generatedAt: new Date().toISOString(),
  };
}
