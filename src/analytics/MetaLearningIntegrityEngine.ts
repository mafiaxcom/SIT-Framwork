// ============================================================
// src/analytics/MetaLearningIntegrityEngine.ts
//
// WR-6.0 Workstream F: Meta-Learning Integrity Engine.
//
// Verifies that learning claims are evidence-backed,
// memory evolution is traceable, intelligence scores
// are reproducible, and conflict detection is evidence-linked.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

// ============================================================
// Types
// ============================================================

export interface LearningClaim {
  id: string;
  title: string;
  /** Number of supporting evidence items. */
  evidenceCount: number;
  /** Whether the claim references specific sessions. */
  hasSessionReferences: boolean;
  /** Whether the claim has a measurable metric. */
  hasMetric: boolean;
}

export interface MemoryEvolutionRecord {
  id: string;
  title: string;
  /** Number of state changes recorded. */
  stateChanges: number;
  /** Whether timestamps are available for tracking. */
  hasTimestamps: boolean;
  /** Whether the evolution is fully traceable. */
  isTraceable: boolean;
}

export interface ReproducibilityRecord {
  inputDataId: string;
  /** Whether multiple runs produce consistent results. */
  isReproducible: boolean;
  /** Number of test runs. */
  runCount: number;
  /** Variance across runs (0 = perfectly consistent). */
  variance: number;
}

export interface ConflictEvidenceLink {
  conflictId: string;
  /** Whether the conflict references specific sessions. */
  hasSessionReferences: boolean;
  /** Number of sessions referenced. */
  sessionReferenceCount: number;
  /** Whether the conflict has a severity assessment. */
  hasSeverity: boolean;
}

export interface MetaLearningIntegrityReport {
  learningClaimResults: LearningClaim[];
  memoryEvolutionResults: MemoryEvolutionRecord[];
  reproducibilityResults: ReproducibilityRecord[];
  conflictEvidenceResults: ConflictEvidenceLink[];
  /** Overall integrity score (0-1). */
  overallIntegrityScore: number;
  /** Number of unsupported learning claims. */
  unsupportedLearningCount: number;
  /** Number of traceability gaps. */
  traceabilityGaps: number;
  /** Whether intelligence scores are reproducible. */
  reproducibilityAssessment: 'pass' | 'partial' | 'fail';
  generatedAt: string;
}

// ============================================================
// MetaLearningIntegrityEngine
// ============================================================

export class MetaLearningIntegrityEngine {
  /**
   * Verify meta-learning integrity.
   *
   * @param claims          Learning claims to verify
   * @param evolutionRecords Memory evolution records
   * @param reproducibility  Reproducibility test results
   * @param conflictLinks    Conflict evidence links
   * @returns MetaLearningIntegrityReport
   */
  verifyIntegrity(
    claims: LearningClaim[],
    evolutionRecords: MemoryEvolutionRecord[],
    reproducibility: ReproducibilityRecord[],
    conflictLinks: ConflictEvidenceLink[],
  ): MetaLearningIntegrityReport {
    const learningClaimResults = this.verifyLearningClaims(claims);
    const memoryEvolutionResults = this.verifyMemoryEvolution(evolutionRecords);
    const reproducibilityResults = this.verifyReproducibility(reproducibility);
    const conflictEvidenceResults = this.verifyConflictEvidence(conflictLinks);

    const allPassed = [
      ...learningClaimResults.map((c) => c.evidenceCount > 0 && (c.hasSessionReferences || c.hasMetric)),
      ...memoryEvolutionResults.map((m) => m.isTraceable),
      ...reproducibilityResults.map((r) => r.isReproducible),
      ...conflictEvidenceResults.map((c) => c.hasSessionReferences && c.hasSeverity),
    ];

    const overallIntegrityScore = allPassed.length > 0
      ? Math.round((allPassed.filter(Boolean).length / allPassed.length) * 100) / 100
      : 0;

    const unsupportedLearningCount = learningClaimResults.filter(
      (c) => c.evidenceCount === 0,
    ).length;

    const traceabilityGaps = memoryEvolutionResults.filter(
      (m) => !m.isTraceable,
    ).length;

    const reproPassed = reproducibilityResults.filter((r) => r.isReproducible).length;
    const reproTotal = reproducibilityResults.length;
    let reproducibilityAssessment: 'pass' | 'partial' | 'fail';
    if (reproTotal === 0) {
      reproducibilityAssessment = 'fail';
    } else if (reproPassed === reproTotal) {
      reproducibilityAssessment = 'pass';
    } else if (reproPassed >= reproTotal / 2) {
      reproducibilityAssessment = 'partial';
    } else {
      reproducibilityAssessment = 'fail';
    }

    return {
      learningClaimResults,
      memoryEvolutionResults,
      reproducibilityResults,
      conflictEvidenceResults,
      overallIntegrityScore,
      unsupportedLearningCount,
      traceabilityGaps,
      reproducibilityAssessment,
      generatedAt: new Date().toISOString(),
    };
  }

  private verifyLearningClaims(claims: LearningClaim[]): LearningClaim[] {
    return claims.map((c) => ({
      ...c,
      evidenceCount: c.evidenceCount,
      hasSessionReferences: c.hasSessionReferences,
      hasMetric: c.hasMetric,
    }));
  }

  private verifyMemoryEvolution(records: MemoryEvolutionRecord[]): MemoryEvolutionRecord[] {
    return records.map((r) => ({
      ...r,
      isTraceable: r.hasTimestamps && r.stateChanges >= 0,
    }));
  }

  private verifyReproducibility(records: ReproducibilityRecord[]): ReproducibilityRecord[] {
    return records.map((r) => ({
      ...r,
      isReproducible: r.variance < 0.1 && r.runCount >= 2,
    }));
  }

  private verifyConflictEvidence(links: ConflictEvidenceLink[]): ConflictEvidenceLink[] {
    return links.map((l) => ({
      ...l,
      hasSessionReferences: l.hasSessionReferences,
      hasSeverity: l.hasSeverity,
    }));
  }
}
