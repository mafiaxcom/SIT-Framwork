// ============================================================
// src/analytics/EvidenceTraceEngine.ts
//
// WR-2.1 Workstream A: Evidence Traceability.
//
// Traces analytics outputs back to source sessions, evidence
// records, archetype classifications, and validator events.
// Fully deterministic, read-only, null-safe.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles null/missing data gracefully
//   3. Deterministic — same input always same output
//   4. No recommendations — trace only
// ============================================================

import type { RealitySession, PhaseTransition } from '../domain/reality-types';
import type { ArchetypeEvidence } from './SessionArchetypeEngine';
import type { EvidenceRecord } from './EvidenceWarehouse';

// ============================================================
// Types
// ============================================================

/** Category of traceable analytics output. */
export type TraceTargetCategory =
  | 'ARCHETYPE'
  | 'VALIDATOR'
  | 'INSIGHT'
  | 'EVIDENCE';

/** A single link in an evidence trail — connects a source to a fact. */
export interface EvidenceLink {
  /** Session ID from which this evidence originates. */
  sessionId: string;
  /** Human-readable description of the evidence. */
  description: string;
  /** Category of this evidence. */
  category: string;
  /** Timestamp of the source event, if available. */
  timestamp: Date | null;
}

/** An evidence trail — ordered sequence of links from analytics output to source data. */
export interface EvidenceTrail {
  /** Identifier for the analytics output being traced. */
  targetId: string;
  /** Category of the analytics output. */
  targetCategory: TraceTargetCategory;
  /** Human-readable description of the target. */
  targetDescription: string;
  /** Ordered evidence links (most recent first). */
  links: EvidenceLink[];
  /** Number of unique source sessions contributing evidence. */
  uniqueSessionCount: number;
}

/** A summary of one evidence trace. */
export interface EvidenceTrace {
  trail: EvidenceTrail;
  /** Whether this trace has at least one evidence link. */
  hasEvidence: boolean;
}

/** Complete evidence trace report for a set of analytics results. */
export interface EvidenceTraceReport {
  /** Total number of traces generated. */
  totalTraces: number;
  /** Number of traces that have at least one evidence link. */
  tracesWithEvidence: number;
  /** All evidence trails. */
  trails: EvidenceTrail[];
  /** Aggregate session coverage — how many unique sessions were referenced. */
  uniqueSessionsReferenced: number;
}

// ============================================================
// EvidenceTraceEngine Class
// ============================================================

export class EvidenceTraceEngine {
  /**
   * Build a complete EvidenceTraceReport by tracing all supported
   * analytics outputs back to their source sessions.
   *
   * @param sessions        Source sessions
   * @param archetypeEvidence  Archetype evidence from SessionArchetypeEngine
   * @param evidenceRecords    Normalized evidence from EvidenceWarehouse
   * @returns EvidenceTraceReport
   */
  buildReport(
    sessions: RealitySession[],
    archetypeEvidence: ArchetypeEvidence[],
    evidenceRecords: EvidenceRecord[],
  ): EvidenceTraceReport {
    const trails: EvidenceTrail[] = [];

    // Trace each unique archetype evidence item
    const seenArchetypeKeys = new Set<string>();
    for (const ev of archetypeEvidence) {
      const key = `${ev.archetypeId}::${ev.sessionId}::${ev.fact}`;
      if (seenArchetypeKeys.has(key)) continue;
      seenArchetypeKeys.add(key);

      const trail = this.traceArchetypeEvidence(ev, sessions, evidenceRecords);
      trails.push(trail);
    }

    // Trace each evidence record
    for (const rec of evidenceRecords) {
      const trail = this.traceEvidenceRecord(rec, sessions);
      trails.push(trail);
    }

    // Deduplicate trails by targetId
    const deduped = this.deduplicateTrails(trails);

    const totalTraces = deduped.length;
    const tracesWithEvidence = deduped.filter((t) => t.links.length > 0).length;
    const allSessionIds = new Set<string>();
    for (const t of deduped) {
      for (const l of t.links) {
        allSessionIds.add(l.sessionId);
      }
    }

    return {
      totalTraces,
      tracesWithEvidence,
      trails: deduped,
      uniqueSessionsReferenced: allSessionIds.size,
    };
  }

  /**
   * Trace a single archetype evidence item back to its source session.
   */
  private traceArchetypeEvidence(
    evidence: ArchetypeEvidence,
    sessions: RealitySession[],
    evidenceRecords: EvidenceRecord[],
  ): EvidenceTrail {
    const sourceSession = sessions.find((s) => s.id === evidence.sessionId);
    const links: EvidenceLink[] = [];

    // Link 1: the archetype fact itself
    links.push({
      sessionId: evidence.sessionId,
      description: evidence.fact,
      category: 'ARCHETYPE',
      timestamp: null,
    });

    // Link 2: related evidence records from the same session
    const relatedRecords = evidenceRecords.filter(
      (r) => r.sessionId === evidence.sessionId,
    );
    for (const rec of relatedRecords) {
      links.push({
        sessionId: rec.sessionId,
        description: rec.description,
        category: rec.category,
        timestamp: rec.timestamp,
      });
    }

    // Link 3: source session metadata if available
    if (sourceSession) {
      links.push({
        sessionId: sourceSession.id,
        description: `Session status: ${sourceSession.status}, phase: ${sourceSession.currentPhase}`,
        category: 'SESSION',
        timestamp: sourceSession.createdAt,
      });

      if (sourceSession.completedAt) {
        links.push({
          sessionId: sourceSession.id,
          description: `Session completed at ${sourceSession.completedAt.toISOString()}`,
          category: 'SESSION',
          timestamp: sourceSession.completedAt,
        });
      }
    }

    // Sort links by timestamp descending (most recent first)
    links.sort((a, b) => {
      if (a.timestamp === null && b.timestamp === null) return 0;
      if (a.timestamp === null) return 1;
      if (b.timestamp === null) return -1;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

    const uniqueSessions = new Set(links.map((l) => l.sessionId));

    return {
      targetId: `ARCHETYPE-EVIDENCE-${evidence.archetypeId}-${evidence.sessionId}`,
      targetCategory: 'ARCHETYPE',
      targetDescription: `Archetype "${evidence.archetypeId}" evidence for session ${evidence.sessionId}`,
      links,
      uniqueSessionCount: uniqueSessions.size,
    };
  }

  /**
   * Trace a single evidence record back to its source session.
   */
  private traceEvidenceRecord(
    record: EvidenceRecord,
    sessions: RealitySession[],
  ): EvidenceTrail {
    const sourceSession = sessions.find((s) => s.id === record.sessionId);
    const links: EvidenceLink[] = [];

    // Link 1: the evidence record itself
    links.push({
      sessionId: record.sessionId,
      description: record.description,
      category: record.category,
      timestamp: record.timestamp,
    });

    // Link 2: phase transitions from the same session
    if (sourceSession) {
      for (const t of sourceSession.phaseTransitions) {
        links.push({
          sessionId: sourceSession.id,
          description: `Phase transition: ${t.fromPhase ?? 'START'} → ${t.toPhase} (${t.reason})`,
          category: 'TRANSITION',
          timestamp: t.transitionedAt,
        });
      }
    }

    links.sort((a, b) => {
      if (a.timestamp === null && b.timestamp === null) return 0;
      if (a.timestamp === null) return 1;
      if (b.timestamp === null) return -1;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

    const uniqueSessions = new Set(links.map((l) => l.sessionId));

    return {
      targetId: `EVIDENCE-RECORD-${record.sessionId}-${record.category}`,
      targetCategory: 'EVIDENCE',
      targetDescription: `Evidence record: ${record.description}`,
      links,
      uniqueSessionCount: uniqueSessions.size,
    };
  }

  /**
   * Deduplicate trails by targetId, keeping the one with more links.
   */
  private deduplicateTrails(trails: EvidenceTrail[]): EvidenceTrail[] {
    const map = new Map<string, EvidenceTrail>();
    for (const trail of trails) {
      const existing = map.get(trail.targetId);
      if (!existing || trail.links.length > existing.links.length) {
        map.set(trail.targetId, trail);
      }
    }
    return Array.from(map.values());
  }
}
