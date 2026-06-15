// ============================================================
// src/analytics/EvidenceWarehouse.ts
//
// WR-1.4 Deliverable 5: EvidenceWarehouse.
//
// Normalizes session data into structured evidence records
// used throughout WR-1.x analytics. Read-only storage
// abstraction — no persistence implementation.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles null/missing data gracefully
//   3. Deterministic — same input always same records
//   4. Evidence normalization only — no analysis or scoring
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface EvidenceRecord {
  sessionId: string;
  category:
    | 'VALIDATION'
    | 'WAITING'
    | 'ENTRY'
    | 'MANAGEMENT'
    | 'REVIEW';
  timestamp: Date;
  description: string;
}

// ============================================================
// EvidenceWarehouse Class
// ============================================================

export class EvidenceWarehouse {
  /**
   * Normalize session data into an array of EvidenceRecord items.
   *
   * Produces records for:
   *   - VALIDATION — phase transitions with invalidation/revert reasons
   *   - WAITING — waiting phase entries and POI contacts
   *   - ENTRY — entry sequence creation and confirmation
   *   - MANAGEMENT — trade management decisions and exit records
   *   - REVIEW — session reviews
   *
   * @param sessions  Array of RealitySession instances
   * @returns Array of EvidenceRecord, sorted by timestamp ascending
   */
  normalize(sessions: RealitySession[]): EvidenceRecord[] {
    if (sessions.length === 0) {
      return [];
    }

    const records: EvidenceRecord[] = [];

    for (const session of sessions) {
      const sid = session.id;

      // ── VALIDATION records from phase transitions ──
      for (const transition of session.phaseTransitions) {
        if (transition.reason.toLowerCase().includes('invalidat')) {
          records.push({
            sessionId: sid,
            category: 'VALIDATION',
            timestamp: transition.transitionedAt,
            description: `Validation failure triggered transition: ${transition.reason}`,
          });
        }
        if (
          transition.reason.toLowerCase().includes('revert') ||
          transition.reason.toLowerCase().includes('round-trip') ||
          transition.reason.toLowerCase().includes('back to')
        ) {
          records.push({
            sessionId: sid,
            category: 'VALIDATION',
            timestamp: transition.transitionedAt,
            description: `Phase reversion: ${transition.reason}`,
          });
        }
      }

      // ── WAITING records ──
      if (session.waitingState) {
        const kpoiRef = session.waitingState.kpoiReference;
        const zoneDesc = kpoiRef
          ? ` for KPOI at ${kpoiRef.zoneType} zone (${kpoiRef.zonePriceRange.upper}–${kpoiRef.zonePriceRange.lower})`
          : '';
        records.push({
          sessionId: sid,
          category: 'WAITING',
          timestamp: session.waitingState.enteredAt,
          description: `Waiting phase entered${zoneDesc}`,
        });
      }

      if (session.poiContact) {
        records.push({
          sessionId: sid,
          category: 'WAITING',
          timestamp: session.poiContact.contactObservedAt,
          description: `POI contact: ${session.poiContact.contactStatus} at ${session.poiContact.contactPrice} with ${session.poiContact.initialReaction} reaction`,
        });
      }

      // ── ENTRY records ──
      if (session.entrySequence) {
        const es = session.entrySequence;
        const entryTime = es.enteredAt ?? session.updatedAt;
        records.push({
          sessionId: sid,
          category: 'ENTRY',
          timestamp: entryTime,
          description: `Entry sequence: status=${es.status}, direction=${es.direction ?? 'N/A'}, confirmed=${es.entryConfirmed}`,
        });
      }

      // ── MANAGEMENT records ──
      if (session.tradeManagement) {
        records.push({
          sessionId: sid,
          category: 'MANAGEMENT',
          timestamp: session.tradeManagement.decidedAt,
          description: `Trade management decision: ${session.tradeManagement.decision}, target=${session.tradeManagement.targetPrice}`,
        });
      }

      if (session.exitRecord) {
        records.push({
          sessionId: sid,
          category: 'MANAGEMENT',
          timestamp: session.exitRecord.exitedAt,
          description: `Exit record: reason=${session.exitRecord.exitReason}, price=${session.exitRecord.exitPrice}, RR=${session.exitRecord.riskReward}`,
        });
      }

      // ── REVIEW records ──
      if (session.sessionReview) {
        records.push({
          sessionId: sid,
          category: 'REVIEW',
          timestamp: session.sessionReview.completedAt,
          description: `Session review: outcome=${session.sessionReview.outcome}, adherence score=${session.sessionReview.processAdherenceScore}`,
        });
      }
    }

    // Sort by timestamp ascending for deterministic output
    records.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    return records;
  }
}
