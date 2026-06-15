// ============================================================
// src/analytics/ResearchKnowledgeBase.ts
//
// WR-5.0 Workstream D: Research Knowledge Base.
//
// Transforms research outputs into a searchable knowledge base.
// Provides read-only retrieval of findings, evidence, supporting
// sessions, and confidence data.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface KnowledgeFinding {
  id: string;
  /** Human-readable title of the finding. */
  title: string;
  /** Detailed finding description. */
  description: string;
  /** Category of the finding. */
  category: 'adherence' | 'validation' | 'progression' | 'archetype' | 'workflow';
  /** Confidence level from 0 to 1. */
  confidence: number;
  /** Number of supporting sessions. */
  evidenceCount: number;
  /** Supporting evidence items (up to 3). */
  evidence: KnowledgeEvidence[];
  /** Supporting session IDs (up to 5). */
  supportingSessionIds: string[];
  /** ISO date the finding was generated. */
  generatedAt: string;
}

export interface KnowledgeEvidence {
  description: string;
  metric: string;
  value: number;
  sessionCount: number;
}

export interface KnowledgeSearchResult {
  findings: KnowledgeFinding[];
  totalCount: number;
  relevanceScores: Record<string, number>;
}

export interface ResearchKnowledgeBaseReport {
  findings: KnowledgeFinding[];
  confidenceDistribution: Record<string, number>;
  categoryBreakdown: Record<string, number>;
  generatedAt: string;
}

// ============================================================
// ResearchKnowledgeBase
// ============================================================

export class ResearchKnowledgeBase {
  /**
   * Build a knowledge base from practitioner sessions.
   *
   * @param sessions  All sessions
   * @returns ResearchKnowledgeBaseReport
   */
  buildKnowledgeBase(sessions: RealitySession[]): ResearchKnowledgeBaseReport {
    const findings: KnowledgeFinding[] = [];

    if (sessions.length === 0) {
      return {
        findings,
        confidenceDistribution: {},
        categoryBreakdown: {},
        generatedAt: new Date().toISOString(),
      };
    }

    findings.push(this.createAdherenceFinding(sessions));
    findings.push(this.createValidationFinding(sessions));
    findings.push(this.createProgressionFinding(sessions));
    findings.push(this.createArchetypeFinding(sessions));
    findings.push(this.createWorkflowFinding(sessions));

    // Filter out findings with no evidence
    const validFindings = findings.filter((f) => f.evidenceCount > 0);

    const confidenceDistribution: Record<string, number> = {};
    const categoryBreakdown: Record<string, number> = {};

    for (const f of validFindings) {
      const confKey = f.confidence >= 0.7 ? 'high' : f.confidence >= 0.4 ? 'medium' : 'low';
      confidenceDistribution[confKey] = (confidenceDistribution[confKey] ?? 0) + 1;
      categoryBreakdown[f.category] = (categoryBreakdown[f.category] ?? 0) + 1;
    }

    return {
      findings: validFindings,
      confidenceDistribution,
      categoryBreakdown,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Search knowledge base for findings matching a query.
   * Simple keyword-based search on title and description.
   *
   * @param findings  The findings to search
   * @param query     Search query
   * @returns KnowledgeSearchResult
   */
  search(findings: KnowledgeFinding[], query: string): KnowledgeSearchResult {
    const lowerQuery = query.toLowerCase();
    const relevanceScores: Record<string, number> = {};
    const matched: KnowledgeFinding[] = [];

    for (const f of findings) {
      let score = 0;
      if (f.title.toLowerCase().includes(lowerQuery)) score += 3;
      if (f.description.toLowerCase().includes(lowerQuery)) score += 2;
      if (f.category.toLowerCase().includes(lowerQuery)) score += 1;
      for (const ev of f.evidence) {
        if (ev.description.toLowerCase().includes(lowerQuery)) score += 1;
      }
      if (score > 0) {
        relevanceScores[f.id] = score;
        matched.push(f);
      }
    }

    // Sort by relevance score descending
    matched.sort((a, b) => (relevanceScores[b.id] ?? 0) - (relevanceScores[a.id] ?? 0));

    return {
      findings: matched,
      totalCount: matched.length,
      relevanceScores,
    };
  }

  /**
   * Retrieve a specific finding by ID.
   *
   * @param findings  The findings to search
   * @param id        Finding ID
   * @returns The finding or null
   */
  retrieveById(findings: KnowledgeFinding[], id: string): KnowledgeFinding | null {
    return findings.find((f) => f.id === id) ?? null;
  }

  /**
   * Retrieve findings by category.
   *
   * @param findings  The findings to filter
   * @param category  Category to filter by
   * @returns Filtered findings
   */
  retrieveByCategory(
    findings: KnowledgeFinding[],
    category: KnowledgeFinding['category'],
  ): KnowledgeFinding[] {
    return findings.filter((f) => f.category === category);
  }

  /**
   * Retrieve evidence for a specific finding.
   *
   * @param findings  The findings
   * @param id        Finding ID
   * @returns Evidence array or empty
   */
  retrieveEvidence(findings: KnowledgeFinding[], id: string): KnowledgeEvidence[] {
    const finding = findings.find((f) => f.id === id);
    return finding?.evidence ?? [];
  }

  /**
   * Retrieve supporting session IDs for a finding.
   *
   * @param findings  The findings
   * @param id        Finding ID
   * @returns Session ID array or empty
   */
  retrieveSupportingSessions(findings: KnowledgeFinding[], id: string): string[] {
    const finding = findings.find((f) => f.id === id);
    return finding?.supportingSessionIds ?? [];
  }

  /**
   * Retrieve confidence for a finding.
   *
   * @param findings  The findings
   * @param id        Finding ID
   * @returns Confidence value or 0
   */
  retrieveConfidence(findings: KnowledgeFinding[], id: string): number {
    const finding = findings.find((f) => f.id === id);
    return finding?.confidence ?? 0;
  }

  // ---- Finding builders ----

  private createAdherenceFinding(sessions: RealitySession[]): KnowledgeFinding {
    const reviewed = sessions.filter((s) => s.sessionReview !== null);
    const highAdherence = reviewed.filter((s) => s.sessionReview!.processAdherenceScore >= 70);

    return {
      id: 'finding_adherence',
      title: 'Process Adherence Distribution',
      description: `Analysis of ${reviewed.length} reviewed sessions shows ${highAdherence.length} sessions (${reviewed.length > 0 ? Math.round(highAdherence.length / reviewed.length * 100) : 0}%) achieving high adherence scores ≥ 70.`,
      category: 'adherence',
      confidence: reviewed.length > 0 ? Math.min(1, reviewed.length / 30 + 0.3) : 0,
      evidenceCount: reviewed.length,
      evidence: [{
        description: 'Sessions with process adherence score ≥ 70',
        metric: 'high_adherence_count',
        value: highAdherence.length,
        sessionCount: highAdherence.length,
      }, {
        description: 'Total reviewed sessions',
        metric: 'total_reviewed',
        value: reviewed.length,
        sessionCount: reviewed.length,
      }],
      supportingSessionIds: highAdherence.slice(0, 5).map((s) => s.id),
      generatedAt: new Date().toISOString(),
    };
  }

  private createValidationFinding(sessions: RealitySession[]): KnowledgeFinding {
    const missingAnalysis = sessions.filter((s) => s.topDownAnalysis === null);
    const failedEntry = sessions.filter(
      (s) => s.entrySequence !== null && !s.entrySequence.entryConfirmed,
    );

    return {
      id: 'finding_validation',
      title: 'Validation Failure Patterns',
      description: `${missingAnalysis.length} sessions missing top-down analysis, ${failedEntry.length} sessions with unconfirmed entries.`,
      category: 'validation',
      confidence: sessions.length > 0 ? Math.min(1, sessions.length / 25 + 0.2) : 0,
      evidenceCount: missingAnalysis.length + failedEntry.length,
      evidence: [{
        description: 'Sessions without top-down analysis',
        metric: 'missing_analysis',
        value: missingAnalysis.length,
        sessionCount: missingAnalysis.length,
      }, {
        description: 'Sessions with failed entry confirmation',
        metric: 'failed_entry',
        value: failedEntry.length,
        sessionCount: failedEntry.length,
      }],
      supportingSessionIds: [
        ...missingAnalysis.slice(0, 3).map((s) => s.id),
        ...failedEntry.slice(0, 2).map((s) => s.id),
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  private createProgressionFinding(sessions: RealitySession[]): KnowledgeFinding {
    const reviewed = sessions
      .filter((s) => s.sessionReview !== null)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (reviewed.length < 3) {
      return {
        id: 'finding_progression',
        title: 'Practitioner Progression Trend',
        description: 'Insufficient data to determine progression trend.',
        category: 'progression',
        confidence: 0.1,
        evidenceCount: 0,
        evidence: [{
          description: 'Reviewed sessions available',
          metric: 'reviewed_sessions',
          value: reviewed.length,
          sessionCount: reviewed.length,
        }],
        supportingSessionIds: [],
        generatedAt: new Date().toISOString(),
      };
    }

    const mid = Math.floor(reviewed.length / 2);
    const firstAvg = reviewed.slice(0, mid).reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / mid;
    const secondAvg = reviewed.slice(mid).reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / (reviewed.length - mid);

    const change = secondAvg - firstAvg;

    return {
      id: 'finding_progression',
      title: 'Practitioner Progression Trend',
      description: `Average adherence ${change > 0 ? 'improved' : change < 0 ? 'declined' : 'remained stable'} by ${Math.abs(Math.round(change * 10) / 10)} points (from ${Math.round(firstAvg)} to ${Math.round(secondAvg)}).`,
      category: 'progression',
      confidence: Math.min(1, reviewed.length / 20 + 0.2),
      evidenceCount: reviewed.length,
      evidence: [{
        description: 'First half average adherence score',
        metric: 'first_half_avg',
        value: Math.round(firstAvg),
        sessionCount: mid,
      }, {
        description: 'Second half average adherence score',
        metric: 'second_half_avg',
        value: Math.round(secondAvg),
        sessionCount: reviewed.length - mid,
      }],
      supportingSessionIds: [reviewed[0].id, reviewed[reviewed.length - 1].id],
      generatedAt: new Date().toISOString(),
    };
  }

  private createArchetypeFinding(sessions: RealitySession[]): KnowledgeFinding {
    const withAnalysis = sessions.filter((s) => s.topDownAnalysis !== null);
    const withEntry = sessions.filter((s) => s.entrySequence !== null);
    const withReview = sessions.filter((s) => s.sessionReview !== null);

    return {
      id: 'finding_archetype',
      title: 'Archetype Distribution',
      description: `${withAnalysis.length} sessions reach planning, ${withEntry.length} reach execution, ${withReview.length} reach review.`,
      category: 'archetype',
      confidence: sessions.length > 0 ? Math.min(1, sessions.length / 20 + 0.2) : 0,
      evidenceCount: sessions.length,
      evidence: [{
        description: 'Sessions completing planning phase',
        metric: 'planning_sessions',
        value: withAnalysis.length,
        sessionCount: withAnalysis.length,
      }, {
        description: 'Sessions completing execution phase',
        metric: 'execution_sessions',
        value: withEntry.length,
        sessionCount: withEntry.length,
      }],
      supportingSessionIds: sessions.slice(0, 5).map((s) => s.id),
      generatedAt: new Date().toISOString(),
    };
  }

  private createWorkflowFinding(sessions: RealitySession[]): KnowledgeFinding {
    const stageCounts: Record<string, number> = {
      planning: sessions.filter((s) => s.topDownAnalysis !== null).length,
      waiting: sessions.filter((s) => s.waitingState !== null).length,
      execution: sessions.filter((s) => s.entrySequence !== null).length,
      management: sessions.filter((s) => s.tradeManagement !== null).length,
      review: sessions.filter((s) => s.sessionReview !== null).length,
    };

    let maxStage = '';
    let maxCount = 0;
    let minStage = '';
    let minCount = Infinity;
    for (const [stage, count] of Object.entries(stageCounts)) {
      if (count > maxCount) { maxCount = count; maxStage = stage; }
      if (count < minCount) { minCount = count; minStage = stage; }
    }

    return {
      id: 'finding_workflow',
      title: 'Workflow Stage Throughput',
      description: `Most reached stage: ${maxStage} (${maxCount} sessions). Least reached stage: ${minStage} (${minCount} sessions).`,
      category: 'workflow',
      confidence: sessions.length > 0 ? Math.min(1, sessions.length / 15 + 0.2) : 0,
      evidenceCount: sessions.length,
      evidence: Object.entries(stageCounts).map(([stage, count]) => ({
        description: `Sessions reaching ${stage} stage`,
        metric: `${stage}_reach`,
        value: count,
        sessionCount: count,
      })),
      supportingSessionIds: sessions.slice(0, 5).map((s) => s.id),
      generatedAt: new Date().toISOString(),
    };
  }
}
