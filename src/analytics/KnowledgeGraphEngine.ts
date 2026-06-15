// ============================================================
// src/analytics/KnowledgeGraphEngine.ts
//
// WR-5.0 Workstream A: Knowledge Graph Engine.
//
// Builds a relationship graph between archetypes, validator
// failures, workflow stages, adherence outcomes, and
// progression curves.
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

/** A node in the knowledge graph. */
export interface GraphNode {
  id: string;
  type: 'archetype' | 'validator_failure' | 'workflow_stage' | 'adherence_outcome' | 'progression_curve';
  label: string;
  /** Frequency or count of occurrences. */
  weight: number;
}

/** A directed edge connecting two graph nodes. */
export interface GraphEdge {
  source: string;
  target: string;
  /** Correlation strength between 0 and 1. */
  strength: number;
  /** Number of sessions supporting this relationship. */
  evidenceCount: number;
  /** Confidence in the relationship. */
  confidence: number;
}

/** Complete knowledge graph output. */
export interface KnowledgeGraphReport {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** ISO timestamp of generation. */
  generatedAt: string;
}

// ============================================================
// KnowledgeGraphEngine
// ============================================================

export class KnowledgeGraphEngine {
  /**
   * Build a knowledge graph from practitioner sessions.
   *
   * @param sessions  All sessions with traderId for cohort/group analysis
   * @returns KnowledgeGraphReport with nodes and edges
   */
  computeReport(sessions: RealitySession[]): KnowledgeGraphReport {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];

    if (sessions.length === 0) {
      return { nodes, edges, generatedAt: new Date().toISOString() };
    }

    // Group sessions by trader for archetype analysis
    const sessionsByTrader = this.groupByTrader(sessions);

    this.addArchetypeNodes(nodes, sessionsByTrader);
    this.addValidatorFailureNodes(nodes, sessions);
    this.addWorkflowStageNodes(nodes, sessions);
    this.addAdherenceOutcomeNodes(nodes, sessions);
    this.addProgressionCurveNodes(nodes, sessionsByTrader);

    this.addArchetypeFailureEdges(edges, nodes, sessionsByTrader, sessions);
    this.addStageAdherenceEdges(edges, nodes, sessions);
    this.addArchetypeProgressionEdges(edges, nodes, sessionsByTrader, sessions);
    this.addFailureStageEdges(edges, nodes, sessions);

    return { nodes, edges, generatedAt: new Date().toISOString() };
  }

  // ---- Internal helpers ----

  private groupByTrader(sessions: RealitySession[]): Map<string, RealitySession[]> {
    const map = new Map<string, RealitySession[]>();
    for (const s of sessions) {
      const key = this.extractTraderId(s);
      if (!key) continue;
      const list = map.get(key);
      if (list) {
        list.push(s);
      } else {
        map.set(key, [s]);
      }
    }
    return map;
  }

  private extractTraderId(session: RealitySession): string | null {
    // Use session ID prefix or any grouping key available
    // For simplicity, use first portion of ID as trader group
    const parts = session.id.replace('session_', '').split('_');
    return parts.length > 1 ? parts[0] : null;
  }

  // ---- Node builders ----

  private addArchetypeNodes(
    nodes: GraphNode[],
    sessionsByTrader: Map<string, RealitySession[]>,
  ): void {
    const archetypeMap = new Map<string, number>();

    for (const [, traderSessions] of sessionsByTrader) {
      const completed = traderSessions.filter(
        (s) => s.sessionReview !== null || s.status === 'COMPLETED',
      );
      if (completed.length <= 3) {
        archetypeMap.set('Beginner Explorer', (archetypeMap.get('Beginner Explorer') ?? 0) + 1);
      } else if (completed.length <= 10) {
        archetypeMap.set('Consistent Practitioner', (archetypeMap.get('Consistent Practitioner') ?? 0) + 1);
      } else {
        archetypeMap.set('Advanced Practitioner', (archetypeMap.get('Advanced Practitioner') ?? 0) + 1);
      }
    }

    for (const [label, count] of archetypeMap) {
      nodes.push({
        id: `archetype_${label.replace(/\s+/g, '_')}`,
        type: 'archetype',
        label,
        weight: count,
      });
    }
  }

  private addValidatorFailureNodes(
    nodes: GraphNode[],
    sessions: RealitySession[],
  ): void {
    const failureMap = new Map<string, number>();
    const failureCategories = [
      { id: 'V-MONTHLY', label: 'Monthly Analysis Failures' },
      { id: 'V-WEEKLY', label: 'Weekly Analysis Failures' },
      { id: 'V-DAILY', label: 'Daily Analysis Failures' },
      { id: 'V-KPOI', label: 'KPOI Identification Failures' },
      { id: 'V-ENTRY', label: 'Entry Sequence Failures' },
      { id: 'V-REVIEW', label: 'Review Phase Failures' },
    ];

    // Infer validator failures from session state (reality sessions don't have explicit validation arrays)
    for (const s of sessions) {
      if (!s.topDownAnalysis) failureMap.set('V-MONTHLY', (failureMap.get('V-MONTHLY') ?? 0) + 1);
      if (!s.executionOpposingMove && s.poiContact) failureMap.set('V-ENTRY', (failureMap.get('V-ENTRY') ?? 0) + 1);
      if (s.sessionReview && s.sessionReview.processAdherenceScore < 50) {
        failureMap.set('V-REVIEW', (failureMap.get('V-REVIEW') ?? 0) + 1);
      }
    }

    for (const cat of failureCategories) {
      const count = failureMap.get(cat.id) ?? 0;
      nodes.push({
        id: `failure_${cat.id.toLowerCase()}`,
        type: 'validator_failure',
        label: cat.label,
        weight: count,
      });
    }
  }

  private addWorkflowStageNodes(
    nodes: GraphNode[],
    sessions: RealitySession[],
  ): void {
    const stageMap = new Map<string, number>();
    const stages = [
      { id: 'planning', label: 'Planning (Top-Down Analysis)' },
      { id: 'waiting', label: 'Waiting (Monitoring)' },
      { id: 'execution', label: 'Execution (Entry)' },
      { id: 'management', label: 'Trade Management' },
      { id: 'review', label: 'Review (Journaling)' },
    ];

    for (const s of sessions) {
      if (s.topDownAnalysis) stageMap.set('planning', (stageMap.get('planning') ?? 0) + 1);
      if (s.waitingState) stageMap.set('waiting', (stageMap.get('waiting') ?? 0) + 1);
      if (s.entrySequence) stageMap.set('execution', (stageMap.get('execution') ?? 0) + 1);
      if (s.tradeManagement) stageMap.set('management', (stageMap.get('management') ?? 0) + 1);
      if (s.sessionReview) stageMap.set('review', (stageMap.get('review') ?? 0) + 1);
    }

    for (const stage of stages) {
      nodes.push({
        id: `stage_${stage.id}`,
        type: 'workflow_stage',
        label: stage.label,
        weight: stageMap.get(stage.id) ?? 0,
      });
    }
  }

  private addAdherenceOutcomeNodes(
    nodes: GraphNode[],
    sessions: RealitySession[],
  ): void {
    let highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;

    for (const s of sessions) {
      if (!s.sessionReview) continue;
      const score = s.sessionReview.processAdherenceScore;
      if (score >= 70) highCount++;
      else if (score >= 40) mediumCount++;
      else lowCount++;
    }

    if (highCount > 0) {
      nodes.push({ id: 'outcome_high_adherence', type: 'adherence_outcome', label: 'High Adherence (70+)', weight: highCount });
    }
    if (mediumCount > 0) {
      nodes.push({ id: 'outcome_medium_adherence', type: 'adherence_outcome', label: 'Medium Adherence (40-69)', weight: mediumCount });
    }
    if (lowCount > 0) {
      nodes.push({ id: 'outcome_low_adherence', type: 'adherence_outcome', label: 'Low Adherence (0-39)', weight: lowCount });
    }
  }

  private addProgressionCurveNodes(
    nodes: GraphNode[],
    sessionsByTrader: Map<string, RealitySession[]>,
  ): void {
    let improvingCount = 0;
    let stableCount = 0;
    let decliningCount = 0;

    for (const [, traderSessions] of sessionsByTrader) {
      const reviewed = traderSessions.filter((s) => s.sessionReview !== null);
      if (reviewed.length < 3) continue;

      // Compare first half vs second half average scores
      const mid = Math.floor(reviewed.length / 2);
      const firstHalf = reviewed.slice(0, mid);
      const secondHalf = reviewed.slice(mid);

      const firstAvg = firstHalf.reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / secondHalf.length;

      const diff = secondAvg - firstAvg;
      if (diff > 5) improvingCount++;
      else if (diff < -5) decliningCount++;
      else stableCount++;
    }

    if (improvingCount > 0) {
      nodes.push({ id: 'curve_improving', type: 'progression_curve', label: 'Improving Trajectory', weight: improvingCount });
    }
    if (stableCount > 0) {
      nodes.push({ id: 'curve_stable', type: 'progression_curve', label: 'Stable Trajectory', weight: stableCount });
    }
    if (decliningCount > 0) {
      nodes.push({ id: 'curve_declining', type: 'progression_curve', label: 'Declining Trajectory', weight: decliningCount });
    }
  }

  // ---- Edge builders ----

  private addArchetypeFailureEdges(
    edges: GraphEdge[],
    nodes: GraphNode[],
    sessionsByTrader: Map<string, RealitySession[]>,
    sessions: RealitySession[],
  ): void {
    const archetypeNodes = nodes.filter((n) => n.type === 'archetype');
    const failureNodes = nodes.filter((n) => n.type === 'validator_failure');

    if (archetypeNodes.length === 0 || failureNodes.length === 0) return;

    for (const aNode of archetypeNodes) {
      for (const fNode of failureNodes) {
        // Compute co-occurrence: fraction of traders with this archetype who have this failure
        let traderWithFailure = 0;
        let traderTotal = 0;

        for (const [, traderSessions] of sessionsByTrader) {
          const archetype = this.classifyArchetype(traderSessions);
          if (!archetype) continue;
          if (archetype !== aNode.label) continue;
          traderTotal++;

          const hasFailure = this.checkFailureInSessions(fNode.id, traderSessions);
          if (hasFailure) traderWithFailure++;
        }

        if (traderTotal > 0 && traderWithFailure > 0) {
          const strength = traderWithFailure / traderTotal;
          edges.push({
            source: aNode.id,
            target: fNode.id,
            strength: Math.round(strength * 100) / 100,
            evidenceCount: traderWithFailure,
            confidence: Math.min(1, traderTotal / 10),
          });
        }
      }
    }
  }

  private addStageAdherenceEdges(
    edges: GraphEdge[],
    nodes: GraphNode[],
    sessions: RealitySession[],
  ): void {
    const stageNodes = nodes.filter((n) => n.type === 'workflow_stage');
    const outcomeNodes = nodes.filter((n) => n.type === 'adherence_outcome');
    if (stageNodes.length === 0 || outcomeNodes.length === 0) return;

    for (const sNode of stageNodes) {
      for (const oNode of outcomeNodes) {
        const sessionsWithStage = sessions.filter((s) => this.sessionHasStage(s, sNode.id));
        if (sessionsWithStage.length === 0) continue;

        const withOutcome = sessionsWithStage.filter((s) => {
          if (!s.sessionReview) return false;
          const score = s.sessionReview.processAdherenceScore;
          if (oNode.id === 'outcome_high_adherence') return score >= 70;
          if (oNode.id === 'outcome_medium_adherence') return score >= 40 && score <= 69;
          if (oNode.id === 'outcome_low_adherence') return score < 40;
          return false;
        });

        if (withOutcome.length > 0) {
          edges.push({
            source: sNode.id,
            target: oNode.id,
            strength: Math.round((withOutcome.length / sessionsWithStage.length) * 100) / 100,
            evidenceCount: withOutcome.length,
            confidence: Math.min(1, sessionsWithStage.length / 20),
          });
        }
      }
    }
  }

  private addArchetypeProgressionEdges(
    edges: GraphEdge[],
    nodes: GraphNode[],
    sessionsByTrader: Map<string, RealitySession[]>,
    sessions: RealitySession[],
  ): void {
    const archetypeNodes = nodes.filter((n) => n.type === 'archetype');
    const curveNodes = nodes.filter((n) => n.type === 'progression_curve');
    if (archetypeNodes.length === 0 || curveNodes.length === 0) return;

    for (const aNode of archetypeNodes) {
      for (const cNode of curveNodes) {
        let withCurve = 0;
        let total = 0;

        for (const [, traderSessions] of sessionsByTrader) {
          const archetype = this.classifyArchetype(traderSessions);
          if (!archetype || archetype !== aNode.label) continue;
          total++;

          const curve = this.classifyProgression(traderSessions);
          if (curve === cNode.label) withCurve++;
        }

        if (total > 0 && withCurve > 0) {
          edges.push({
            source: aNode.id,
            target: cNode.id,
            strength: Math.round((withCurve / total) * 100) / 100,
            evidenceCount: withCurve,
            confidence: Math.min(1, total / 10),
          });
        }
      }
    }
  }

  private addFailureStageEdges(
    edges: GraphEdge[],
    nodes: GraphNode[],
    sessions: RealitySession[],
  ): void {
    const failureNodes = nodes.filter((n) => n.type === 'validator_failure');
    const stageNodes = nodes.filter((n) => n.type === 'workflow_stage');
    if (failureNodes.length === 0 || stageNodes.length === 0) return;

    for (const fNode of failureNodes) {
      for (const sNode of stageNodes) {
        const sessionsWithFailure = sessions.filter((s) => this.checkFailureInSession(fNode.id, s));
        if (sessionsWithFailure.length === 0) continue;

        const withStage = sessionsWithFailure.filter((s) => this.sessionHasStage(s, sNode.id));
        if (withStage.length > 0) {
          edges.push({
            source: fNode.id,
            target: sNode.id,
            strength: Math.round((withStage.length / sessionsWithFailure.length) * 100) / 100,
            evidenceCount: withStage.length,
            confidence: Math.min(1, sessionsWithFailure.length / 15),
          });
        }
      }
    }
  }

  // ---- Utility helpers ----

  private classifyArchetype(traderSessions: RealitySession[]): string | null {
    const completed = traderSessions.filter(
      (s) => s.sessionReview !== null || s.status === 'COMPLETED',
    );
    if (completed.length <= 3) return 'Beginner Explorer';
    if (completed.length <= 10) return 'Consistent Practitioner';
    return 'Advanced Practitioner';
  }

  private classifyProgression(traderSessions: RealitySession[]): string | null {
    const reviewed = traderSessions.filter((s) => s.sessionReview !== null);
    if (reviewed.length < 3) return null;

    const mid = Math.floor(reviewed.length / 2);
    const firstHalf = reviewed.slice(0, mid);
    const secondHalf = reviewed.slice(mid);

    const firstAvg = firstHalf.reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / secondHalf.length;

    const diff = secondAvg - firstAvg;
    if (diff > 5) return 'Improving Trajectory';
    if (diff < -5) return 'Declining Trajectory';
    return 'Stable Trajectory';
  }

  private checkFailureInSessions(failureId: string, sessions: RealitySession[]): boolean {
    return sessions.some((s) => this.checkFailureInSession(failureId, s));
  }

  private checkFailureInSession(failureId: string, session: RealitySession): boolean {
    switch (failureId) {
      case 'failure_v-monthly':
        return session.topDownAnalysis === null;
      case 'failure_v-weekly':
        return session.topDownAnalysis !== null && session.topDownAnalysis.weeklyAnalysis?.biasConfirmation !== session.topDownAnalysis.finalBias;
      case 'failure_v-daily':
        return session.topDownAnalysis !== null && session.topDownAnalysis.cascadeAgreement === 'WARNING';
      case 'failure_v-kpoi':
        return session.topDownAnalysis !== null && session.topDownAnalysis.overallConfidence === 'LOW';
      case 'failure_v-kpoi':
        return session.topDownAnalysis !== null && session.topDownAnalysis.overallConfidence === 'LOW';
      case 'failure_v-entry':
        return session.entrySequence !== null && !session.entrySequence.entryConfirmed;
      case 'failure_v-review':
        return session.sessionReview !== null && session.sessionReview.processAdherenceScore < 50;
      default:
        return false;
    }
  }

  private sessionHasStage(session: RealitySession, stageId: string): boolean {
    switch (stageId) {
      case 'stage_planning':
        return session.topDownAnalysis !== null;
      case 'stage_waiting':
        return session.waitingState !== null;
      case 'stage_execution':
        return session.entrySequence !== null;
      case 'stage_management':
        return session.tradeManagement !== null;
      case 'stage_review':
        return session.sessionReview !== null;
      default:
        return false;
    }
  }
}
