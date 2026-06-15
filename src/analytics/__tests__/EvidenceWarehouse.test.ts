// ============================================================
// test: EvidenceWarehouse.test.ts
//
// WR-1.4 Deliverable 5: EvidenceWarehouse unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { EvidenceWarehouse } from '../EvidenceWarehouse';
import { RealitySession, SessionPhase, SessionStatus } from '../../domain/reality-types';

function minimalSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: `sess-${Math.random().toString(36).slice(2)}` as any,
    status: SessionStatus.IN_PLANNING,
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: null,
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: null,
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function fullSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    status: SessionStatus.COMPLETED,
    currentPhase: SessionPhase.REVIEW,
    topDownAnalysis: {
      instrumentSelection: { instrument: 'EURUSD', selectedAt: new Date() },
      monthlyAnalysis: {
        instrument: 'EURUSD',
        bias: 'BULLISH' as any,
        channel: { upper: 1.15, lower: 1.10 },
        channelPosition: 'bottom',
        evidence: 'Uptrend',
        completedAt: new Date(),
      },
      weeklyAnalysis: {
        biasConfirmation: 'BULLISH' as any,
        divergence: 'NONE' as any,
        structure: 'UPTREND' as any,
        channel: null,
        macroOpposingMove: { direction: 'BULLISH' as any, boundaries: { upper: 1.14, lower: 1.11 }, rationale: 'test' },
        pastFloors: [],
        evidence: 'test',
        completedAt: new Date(),
      },
      dailyAnalysis: {
        structure: 'Range',
        pastFloorsWithinOpposingMove: [],
        observations: 'Price approaching KPOI',
        completedAt: new Date(),
      },
      keyPointOfInterest: {
        zoneType: 'DEMAND' as any,
        zonePriceRange: { upper: 1.1050, lower: 1.1000 },
        identificationTimeframe: 'H4' as any,
        orderBlock: null,
        responsibleForBreakingPastFloor: 'N/A',
        zoneRole: 'REVERSAL' as any,
        rationale: 'Key demand zone',
        confidence: 'HIGH' as any,
        completedAt: new Date(),
      },
      finalBias: 'BULLISH' as any,
      cascadeAgreement: 'FULL' as any,
      overallConfidence: 'HIGH' as any,
      completedAt: new Date(),
    },
    waitingState: {
      kpoiReference: null as any,
      enteredAt: new Date('2026-01-01T11:00:00Z'),
      durationMs: 3600000,
      observations: [],
      priceRelativeToKpoi: 'above' as any,
      relatedInstruments: [],
    },
    poiContact: {
      kpoiReference: null as any,
      contactStatus: 'CONTACTED' as any,
      contactPrice: 1.1020,
      initialReaction: 'REJECTION' as any,
      priceActionDescription: 'Price rejected at KPOI',
      contactObservedAt: new Date('2026-01-01T12:00:00Z'),
    },
    entrySequence: {
      levelsReference: null as any,
      levelBroken: 1.1020,
      breakObservedAt: new Date('2026-01-01T12:30:00Z'),
      retestObserved: true,
      retestObservedAt: new Date('2026-01-01T13:00:00Z'),
      retestDescription: 'Clean retest',
      rejectionObserved: true,
      rejectionQuality: 'CLEAR' as any,
      rejectionObservedAt: new Date('2026-01-01T13:15:00Z'),
      entryConfirmed: true,
      entryPrice: 1.1030,
      direction: 'LONG' as any,
      positionSize: 1,
      stopLoss: 1.0990,
      stopLossLevelReference: null,
      entryRationale: 'Clean rejection at retest',
      enteredAt: new Date('2026-01-01T13:30:00Z'),
      status: 'ENTERED' as any,
    },
    tradeManagement: {
      entryReference: null as any,
      decision: 'HOLD' as any,
      rationale: 'Hold for target',
      exitCriteria: 'Target hit',
      targetPrice: 1.1100,
      targetLevel: 1.1100,
      decidedAt: new Date('2026-01-01T14:00:00Z'),
    },
    exitRecord: {
      managementReference: null as any,
      exitPrice: 1.1090,
      exitReason: 'TARGET_HIT' as any,
      exitDescription: 'Target reached',
      riskReward: 2.0,
      exitedAt: new Date('2026-01-01T15:00:00Z'),
    },
    sessionReview: {
      outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
      processReflection: 'Good process discipline.',
      emotionalState: 'Calm',
      whatWentWell: 'Followed the plan',
      whatToImprove: 'Entry timing',
      keyLesson: 'Patience pays off',
      processAdherenceScore: 85,
      completedAt: new Date('2026-01-01T16:00:00Z'),
    },
    completedAt: new Date('2026-01-01T16:00:00Z'),
    phaseTransitions: [
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
      { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date('2026-01-01T13:30:00Z'), reason: 'Entry confirmed' },
      { fromPhase: SessionPhase.MANAGEMENT, toPhase: SessionPhase.REVIEW, transitionedAt: new Date('2026-01-01T15:00:00Z'), reason: 'Exit executed' },
    ],
    ...overrides,
  });
}

describe('EvidenceWarehouse', () => {
  it('constructor works', () => {
    const warehouse = new EvidenceWarehouse();
    expect(warehouse).toBeInstanceOf(EvidenceWarehouse);
  });

  it('returns empty array for empty sessions', () => {
    const warehouse = new EvidenceWarehouse();
    expect(warehouse.normalize([])).toHaveLength(0);
  });

  it('returns empty array for session with no evidence data', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([minimalSession()]);
    expect(records).toHaveLength(0);
  });

  it('generates records for full session', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    expect(records.length).toBeGreaterThan(0);
  });

  it('generates WAITING records', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    const waitingRecords = records.filter((r) => r.category === 'WAITING');
    expect(waitingRecords.length).toBeGreaterThanOrEqual(1);
  });

  it('generates ENTRY records', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    const entryRecords = records.filter((r) => r.category === 'ENTRY');
    expect(entryRecords.length).toBeGreaterThanOrEqual(1);
  });

  it('generates MANAGEMENT records', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    const mgmtRecords = records.filter((r) => r.category === 'MANAGEMENT');
    expect(mgmtRecords.length).toBeGreaterThanOrEqual(2); // trade management + exit
  });

  it('generates REVIEW records', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    const reviewRecords = records.filter((r) => r.category === 'REVIEW');
    expect(reviewRecords.length).toBeGreaterThanOrEqual(1);
  });

  it('generates VALIDATION records for invalidation transitions', () => {
    const warehouse = new EvidenceWarehouse();
    const session = fullSession({
      phaseTransitions: [
        { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.PLANNING, transitionedAt: new Date('2026-01-01T14:00:00Z'), reason: 'Invalidation triggered revert' },
      ],
    });
    const records = warehouse.normalize([session]);
    const validationRecords = records.filter((r) => r.category === 'VALIDATION');
    expect(validationRecords.length).toBeGreaterThanOrEqual(1);
  });

  it('records have required fields', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    for (const record of records) {
      expect(record).toHaveProperty('sessionId');
      expect(record).toHaveProperty('category');
      expect(record).toHaveProperty('timestamp');
      expect(record).toHaveProperty('description');
      expect(record.sessionId).toBeTruthy();
    }
    expect(records[0].sessionId).toBeTruthy();
  });

  it('records are sorted by timestamp ascending', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    for (let i = 1; i < records.length; i++) {
      expect(records[i].timestamp.getTime()).toBeGreaterThanOrEqual(
        records[i - 1].timestamp.getTime(),
      );
    }
  });

  it('is deterministic — same input produces same records', () => {
    const warehouse = new EvidenceWarehouse();
    const session = fullSession();
    const records1 = warehouse.normalize([session]);
    const records2 = warehouse.normalize([session]);
    expect(records1.length).toBe(records2.length);
    for (let i = 0; i < records1.length; i++) {
      expect(records1[i].sessionId).toBe(records2[i].sessionId);
      expect(records1[i].category).toBe(records2[i].category);
      expect(records1[i].description).toBe(records2[i].description);
    }
  });

  it('is read-only — no mutation', () => {
    const warehouse = new EvidenceWarehouse();
    const session = fullSession();
    const sessionIdBefore = session.id;
    warehouse.normalize([session]);
    expect(session.id).toBe(sessionIdBefore);
  });

  it('handles multiple sessions', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession({ id: 'sess-1' as any }), fullSession({ id: 'sess-2' as any })]);
    expect(records.length).toBeGreaterThan(0);
    const uniqueSessions = new Set(records.map((r) => r.sessionId));
    expect(uniqueSessions.size).toBe(2);
  });

  it('categories are one of the allowed values', () => {
    const warehouse = new EvidenceWarehouse();
    const records = warehouse.normalize([fullSession()]);
    const allowedCategories = ['VALIDATION', 'WAITING', 'ENTRY', 'MANAGEMENT', 'REVIEW'];
    for (const record of records) {
      expect(allowedCategories).toContain(record.category);
    }
  });
});
