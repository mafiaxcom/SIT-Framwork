// ============================================================
// src/analytics/KnowledgeIntegrityEngine.ts
//
// WR-5.0 Workstream F: Knowledge Integrity Engine.
//
// Verifies that every knowledge claim links to evidence,
// every memory links to research, and every relationship
// links to source analytics.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

// ============================================================
// Types (no RealitySession dependency — operates on metadata)
// ============================================================

export interface ClaimIntegrity {
  claimId: string;
  claimTitle: string;
  /** Whether the claim has supporting evidence. */
  hasEvidence: boolean;
  /** Number of evidence items linked. */
  evidenceCount: number;
  /** Whether the claim has at least one reference. */
  hasReferences: boolean;
  /** Whether the claim passes integrity check. */
  passed: boolean;
}

export interface MemoryIntegrity {
  memoryId: string;
  memoryTitle: string;
  /** Whether the memory links to research findings. */
  hasResearchLink: boolean;
  /** Whether confidence is properly set. */
  hasConfidence: boolean;
  /** Whether first/last observed timestamps exist. */
  hasTimeline: boolean;
  /** Number of supporting evidence items. */
  evidenceCount: number;
  /** Whether the memory passes integrity check. */
  passed: boolean;
}

export interface RelationshipIntegrity {
  relationshipSource: string;
  relationshipTarget: string;
  /** Whether the relationship has a strength score. */
  hasStrengthScore: boolean;
  /** Whether the relationship has an evidence count. */
  hasEvidenceCount: boolean;
  /** Whether the relationship has a confidence score. */
  hasConfidenceScore: boolean;
  /** Whether the relationship passes integrity check. */
  passed: boolean;
}

/** Input representing a knowledge claim to verify. */
export interface IntegrityCheckInput {
  claims: ClaimInput[];
  memories: MemoryInput[];
  relationships: RelationshipInput[];
}

export interface ClaimInput {
  id: string;
  title: string;
  evidence: unknown[];
  references: string[];
}

export interface MemoryInput {
  id: string;
  title: string;
  researchLinks: string[];
  confidence: number | null;
  firstObserved: string | null;
  lastObserved: string | null;
  evidence: unknown[];
}

export interface RelationshipInput {
  source: string;
  target: string;
  strength: number | null;
  evidenceCount: number | null;
  confidence: number | null;
}

export interface IntegrityReport {
  claimResults: ClaimIntegrity[];
  memoryResults: MemoryIntegrity[];
  relationshipResults: RelationshipIntegrity[];
  /** Overall integrity score from 0 to 1. */
  overallIntegrityScore: number;
  /** Total orphan count (claims/memories with no evidence). */
  orphanCount: number;
  /** Total unsupported claim count. */
  unsupportedClaimCount: number;
  /** ISO timestamp of generation. */
  generatedAt: string;
}

// ============================================================
// KnowledgeIntegrityEngine
// ============================================================

export class KnowledgeIntegrityEngine {
  /**
   * Verify the integrity of knowledge claims, memories, and relationships.
   *
   * @param input  Integrity check input with claims, memories, relationships
   * @returns IntegrityReport
   */
  verifyIntegrity(input: IntegrityCheckInput): IntegrityReport {
    const claimResults = this.verifyClaims(input.claims);
    const memoryResults = this.verifyMemories(input.memories);
    const relationshipResults = this.verifyRelationships(input.relationships);

    const allPassed = [
      ...claimResults.map((c) => c.passed),
      ...memoryResults.map((m) => m.passed),
      ...relationshipResults.map((r) => r.passed),
    ];

    const overallIntegrityScore =
      allPassed.length > 0
        ? Math.round((allPassed.filter(Boolean).length / allPassed.length) * 100) / 100
        : 0;

    const orphanCount = [
      ...claimResults.filter((c) => !c.hasEvidence),
      ...memoryResults.filter((m) => m.evidenceCount === 0),
    ].length;

    const unsupportedClaimCount = claimResults.filter((c) => !c.passed).length;

    return {
      claimResults,
      memoryResults,
      relationshipResults,
      overallIntegrityScore,
      orphanCount,
      unsupportedClaimCount,
      generatedAt: new Date().toISOString(),
    };
  }

  // ---- Claim verification ----

  private verifyClaims(claims: ClaimInput[]): ClaimIntegrity[] {
    return claims.map((c) => {
      const hasEvidence = c.evidence.length > 0;
      const hasReferences = c.references.length > 0;
      // A claim passes if it has at least some evidence or references
      const passed = hasEvidence || hasReferences;

      return {
        claimId: c.id,
        claimTitle: c.title,
        hasEvidence,
        evidenceCount: c.evidence.length,
        hasReferences,
        passed,
      };
    });
  }

  // ---- Memory verification ----

  private verifyMemories(memories: MemoryInput[]): MemoryIntegrity[] {
    return memories.map((m) => {
      const hasResearchLink = m.researchLinks.length > 0;
      const hasConfidence = m.confidence !== null && m.confidence > 0;
      const hasTimeline = m.firstObserved !== null && m.lastObserved !== null;
      const evidenceCount = m.evidence.length;
      // A memory passes if it links to research, has confidence, and has evidence
      const passed = hasResearchLink && hasConfidence && evidenceCount > 0;

      return {
        memoryId: m.id,
        memoryTitle: m.title,
        hasResearchLink,
        hasConfidence,
        hasTimeline,
        evidenceCount,
        passed,
      };
    });
  }

  // ---- Relationship verification ----

  private verifyRelationships(relationships: RelationshipInput[]): RelationshipIntegrity[] {
    return relationships.map((r) => {
      const hasStrengthScore = r.strength !== null && r.strength >= 0;
      const hasEvidenceCount = r.evidenceCount !== null && r.evidenceCount > 0;
      const hasConfidenceScore = r.confidence !== null && r.confidence > 0;
      // A relationship passes if it has all three: strength, evidence, confidence
      const passed = hasStrengthScore && hasEvidenceCount && hasConfidenceScore;

      return {
        relationshipSource: r.source,
        relationshipTarget: r.target,
        hasStrengthScore,
        hasEvidenceCount,
        hasConfidenceScore,
        passed,
      };
    });
  }
}
