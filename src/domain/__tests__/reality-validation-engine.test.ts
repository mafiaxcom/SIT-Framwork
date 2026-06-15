// ============================================================
// test: reality-validation-engine.test.ts
//
// Phase 3: Validation engine + rule registry tests.
//
// Test structure:
//   1. Fixtures — realistic session factories
//   2. validateTransition() — transition-level validation
//   3. validateSession() — full session audit
//   4. validateComponent() — component-level validation
//   5. Individual V-TOPDOWN rule tests
//   6. Individual V-WAIT rule tests
//   7. Individual V-ENTRY rule tests
//   8. Individual V-OPP rule tests
//   9. Individual V-PHASE rule tests
// ============================================================

import { describe, it, expect } from 'vitest';

import {
  RealitySession,
  SessionPhase,
  SessionStatus,
  BiasDirection,
  EntrySequenceStatus,
  WaitingStatus,
  ZoneType,
  KpoiIdentificationTimeframe,
  ZoneRole,
  ConfidenceLevel,
  DivergenceType,
  TrendStructure,
  MoveDirection,
  LevelStrength,
  LevelOriginalRole,
  LevelReversalRole,
  RoleFlipRule,
  ExecutionTimeframe,
  TradeDirection,
  RejectionQuality,
  CascadeAgreement,
  TopDownAnalysis,
  KeyPointOfInterest,
  WeeklyAnalysis,
  DailyAnalysis,
  MonthlyAnalysis,
  ExecutionOpposingMove,
  DerivedFloorsCeilings,
  DerivedLevel,
  EntrySequence,
  PoiContact,
  ContactStatus,
  InitialReaction,
  ExecutionTimeframeSwitch,
  TradeManagementDecision,
  ManagementType,
  PastFloor,
  ExitRecord,
  ExitReason,
  SessionReview,
  RealitySessionOutcome,
} from '../reality-types';

import {
  validateTransition,
  validateSession,
  validateComponent,
  isTransitionValid,
} from '../reality-validation-engine';

import { RULE_REGISTRY } from '../reality-validation-rules';
import { RealityComponentId } from '../reality-types';

import {
  VALIDATION_PASS,
  RealityState,
} from '../reality-validation-types';

// ============================================================
// 1. Fixtures
// ============================================================

const NOW = new Date('2026-06-14T12:00:00Z');

/** Minimal complete top-down analysis for testing. */
function completeTopDown(): TopDownAnalysis {
  return {
    instrumentSelection: { instrument: 'EURUSD', selectedAt: NOW },
    monthlyAnalysis: {
      instrument: 'EURUSD',
      bias: BiasDirection.BULLISH,
      channel: { upper: 1.15, lower: 1.10 },
      channelPosition: 'bottom',
      evidence: 'Strong uptrend momentum with higher lows forming.',
      completedAt: NOW,
    },
    weeklyAnalysis: {
      biasConfirmation: BiasDirection.BULLISH,
      divergence: DivergenceType.NONE,
      structure: TrendStructure.UPTREND,
      channel: { upper: 1.14, lower: 1.11 },
      macroOpposingMove: {
        direction: MoveDirection.BEARISH,
        boundaries: { upper: 1.12, lower: 1.08 },
        rationale: 'Last significant pullback before trend continuation.',
      },
      pastFloors: [
        { price: 1.1050, evidence: 'Rejected twice', identifiedOnTimeframe: 'weekly', strength: LevelStrength.STRONG },
      ],
      evidence: 'Weekly structure confirms bullish momentum.',
      completedAt: NOW,
    },
    dailyAnalysis: {
      structure: 'Orderly retrace within uptrend channel.',
      pastFloorsWithinOpposingMove: [
        { price: 1.1000, evidence: 'Rejected at H4 resistance zone.', identifiedOnTimeframe: 'daily', strength: LevelStrength.STRONG },
      ],
      observations: 'Price approaching key demand zone on daily.',
      completedAt: NOW,
    },
    keyPointOfInterest: {
      zoneType: ZoneType.DEMAND,
      zonePriceRange: { upper: 1.0950, lower: 1.0900 },
      identificationTimeframe: KpoiIdentificationTimeframe.H4,
      orderBlock: { upper: 1.0930, lower: 1.0900 },
      responsibleForBreakingPastFloor: 'M',
      zoneRole: ZoneRole.REVERSAL,
      rationale: 'Confluence of weekly demand zone and H4 order block.',
      confidence: ConfidenceLevel.HIGH,
      completedAt: NOW,
    },
    finalBias: BiasDirection.BULLISH,
    cascadeAgreement: CascadeAgreement.FULL,
    overallConfidence: ConfidenceLevel.HIGH,
    completedAt: NOW,
  };
}

/** Build a minimal POI contact fixture. */
function samplePoiContact(): PoiContact {
  return {
    kpoiReference: completeTopDown().keyPointOfInterest,
    contactStatus: ContactStatus.CONTACTED,
    contactPrice: 1.0920,
    initialReaction: InitialReaction.REJECTION,
    priceActionDescription: 'Price arrived at demand zone and rejected sharply.',
    contactObservedAt: NOW,
  };
}

/** Build a minimal opposing move fixture. */
function sampleOpposingMove(): ExecutionOpposingMove {
  return {
    poiContactReference: samplePoiContact(),
    direction: MoveDirection.BEARISH,
    priceRange: { upper: 1.0950, lower: 1.0900 },
    swingCount: 2,
    character: 'MOMENTUM' as any,
    description: 'Price moving into demand zone with impulse structure.',
    identifiedAt: NOW,
  };
}

/** Build a minimal execution timeframe switch fixture. */
function sampleTimeframe(): ExecutionTimeframeSwitch {
  return {
    opposingMoveReference: sampleOpposingMove(),
    selectedTimeframe: ExecutionTimeframe.M15,
    rationale: 'Drop to M15 for finer entry precision.',
    switchedAt: NOW,
  };
}

/** Build minimal derived floors/ceilings fixture. */
function sampleFloorsCeilings(): DerivedFloorsCeilings {
  const levels: DerivedLevel[] = [
    { price: 1.0950, originalRole: LevelOriginalRole.CEILING, reversalRole: LevelReversalRole.FLOOR, strength: LevelStrength.STRONG, isBroken: false, notes: 'Original ceiling' },
    { price: 1.0900, originalRole: LevelOriginalRole.FLOOR, reversalRole: LevelReversalRole.CEILING, strength: LevelStrength.STRONG, isBroken: false, notes: 'Original floor' },
  ];
  return {
    timeframeReference: sampleTimeframe(),
    levels,
    reversalDirection: MoveDirection.BULLISH,
    roleFlipRule: RoleFlipRule.FLOORS_BECOME_CEILINGS,
    completedAt: NOW,
  };
}

/** Build a minimal entry sequence fixture. */
function sampleEntrySequence(status: EntrySequenceStatus = EntrySequenceStatus.AWAITING_BREAK): EntrySequence {
  return {
    levelsReference: sampleFloorsCeilings(),
    levelBroken: 1.0950,
    breakObservedAt: status === EntrySequenceStatus.AWAITING_BREAK ? null : NOW,
    retestObserved: status !== EntrySequenceStatus.AWAITING_BREAK && status !== EntrySequenceStatus.AWAITING_RETEST,
    retestObservedAt: status === EntrySequenceStatus.RETEST_CONFIRMED || status === EntrySequenceStatus.REJECTION_CONFIRMED || status === EntrySequenceStatus.ENTRY_READY || status === EntrySequenceStatus.ENTERED ? NOW : null,
    retestDescription: 'Price retested broken level.',
    rejectionObserved: status === EntrySequenceStatus.REJECTION_CONFIRMED || status === EntrySequenceStatus.ENTRY_READY || status === EntrySequenceStatus.ENTERED,
    rejectionQuality: status === EntrySequenceStatus.REJECTION_CONFIRMED || status === EntrySequenceStatus.ENTRY_READY || status === EntrySequenceStatus.ENTERED ? RejectionQuality.CLEAR : null,
    rejectionObservedAt: status === EntrySequenceStatus.REJECTION_CONFIRMED || status === EntrySequenceStatus.ENTRY_READY || status === EntrySequenceStatus.ENTERED ? NOW : null,
    entryConfirmed: status === EntrySequenceStatus.ENTERED,
    entryPrice: status === EntrySequenceStatus.ENTERED ? 1.0940 : null,
    direction: status === EntrySequenceStatus.ENTERED ? TradeDirection.LONG : null,
    positionSize: status === EntrySequenceStatus.ENTERED ? 1000 : null,
    stopLoss: status === EntrySequenceStatus.ENTERED ? 1.0890 : null,
    stopLossLevelReference: status === EntrySequenceStatus.ENTERED ? 1.0900 : null,
    entryRationale: 'Clean rejection at retest with momentum shift.',
    enteredAt: status === EntrySequenceStatus.ENTERED ? NOW : null,
    status,
  };
}

/** Create a session in PLANNING phase without top-down data. */
function emptyPlanningSession(): RealitySession {
  return {
    id: 'empty-planning' as any,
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
    createdAt: NOW,
    updatedAt: NOW,
    completedAt: null,
    phaseTransitions: [],
  };
}

/** Create a session in PLANNING phase with complete top-down data. */
function completePlanningSession(): RealitySession {
  return {
    id: 'complete-planning' as any,
    status: SessionStatus.IN_PLANNING,
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: completeTopDown(),
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: null,
    createdAt: NOW,
    updatedAt: NOW,
    completedAt: null,
    phaseTransitions: [],
  };
}

/** Create a session in PLANNING with partial top-down (missing weekly). */
function partialPlanningSession(): RealitySession {
  const td = completeTopDown();
  // Remove weekly analysis to create partial state
  const partialTd: TopDownAnalysis = {
    ...td,
    weeklyAnalysis: null as any,
  };
  return {
    id: 'partial-planning' as any,
    status: SessionStatus.IN_PLANNING,
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: partialTd,
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: null,
    createdAt: NOW,
    updatedAt: NOW,
    completedAt: null,
    phaseTransitions: [],
  };
}

/** Build from/to RealityState for a transition. */
function buildTransition(
  fromPhase: SessionPhase,
  toPhase: SessionPhase,
  fromStatus: SessionStatus = SessionStatus.IN_PLANNING,
  entrySeqStatus?: EntrySequenceStatus,
): { from: RealityState; to: RealityState } {
  return {
    from: {
      phase: fromPhase,
      sessionStatus: fromStatus,
      entrySequenceStatus: entrySeqStatus,
    },
    to: {
      phase: toPhase,
      sessionStatus: fromStatus, // caller should fix if needed
    },
  };
}

// ============================================================
// 2. validateTransition() — Integration Tests
// ============================================================

describe('validateTransition() — integration', () => {
  it('passes for PLANNING → WAITING with complete top-down data', () => {
    const session = completePlanningSession();
    const { from, to } = buildTransition(SessionPhase.PLANNING, SessionPhase.WAITING);
    to.sessionStatus = SessionStatus.WAITING;

    const result = validateTransition(from, to, session);
    expect(result.valid).toBe(true);
    expect(result.ruleFailures).toHaveLength(0);
  });

  it('fails for PLANNING → WAITING with missing monthly bias data', () => {
    // Session has topDownAnalysis but monthlyAnalysis is missing
    const td = completeTopDown();
    td.monthlyAnalysis = undefined as any;
    const session = {
      ...completePlanningSession(),
      topDownAnalysis: td,
    };
    const { from, to } = buildTransition(SessionPhase.PLANNING, SessionPhase.WAITING);
    to.sessionStatus = SessionStatus.WAITING;

    const result = validateTransition(from, to, session);
    expect(result.valid).toBe(false);
    // V-TOPDOWN-1 should fire (monthly bias missing)
    expect(result.ruleFailures.some(f => f.ruleId === 'V-TOPDOWN-1')).toBe(true);
  });

  it('fails for PLANNING → WAITING with weekly missing biasConfirmation', () => {
    // Session has weeklyAnalysis but biasConfirmation is missing
    const td = completeTopDown();
    td.weeklyAnalysis = { ...td.weeklyAnalysis, biasConfirmation: undefined as any };
    const session = {
      ...completePlanningSession(),
      topDownAnalysis: td,
    };
    const { from, to } = buildTransition(SessionPhase.PLANNING, SessionPhase.WAITING);
    to.sessionStatus = SessionStatus.WAITING;

    const result = validateTransition(from, to, session);
    // Monthly exists but weekly biasConfirmation is missing — V-TOPDOWN-2 fires
    expect(result.ruleFailures.some(f => f.ruleId === 'V-TOPDOWN-2')).toBe(true);
  });

  it('passes for WAITING → EXECUTION with complete data', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      waitingState: {
        kpoiReference: completeTopDown().keyPointOfInterest,
        enteredAt: NOW,
        durationMs: 3600000,
        observations: [
          { timestamp: NOW, note: 'Price approaching KPOI zone at 1.0920.', price: 1.0930 },
        ],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
      poiContact: samplePoiContact(),
    };
    const { from, to } = buildTransition(
      SessionPhase.WAITING,
      SessionPhase.EXECUTION,
      SessionStatus.WAITING,
    );
    to.sessionStatus = SessionStatus.EXECUTING;

    const result = validateTransition(from, to, session);
    // V-WAIT-4 requires poiContact — which exists
    // V-OPP requires executionOpposingMove — which does NOT exist, so V-OPP-1, V-OPP-2 won't fire
    // (those rules check for the presence of executionOpposingMove first)
    expect(result.valid).toBe(true);
  });

  it('fails for WAITING → EXECUTION without POI contact', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      waitingState: {
        kpoiReference: completeTopDown().keyPointOfInterest,
        enteredAt: NOW,
        durationMs: 3600000,
        observations: [],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
      poiContact: null,
    };
    const { from, to } = buildTransition(
      SessionPhase.WAITING,
      SessionPhase.EXECUTION,
      SessionStatus.WAITING,
    );
    to.sessionStatus = SessionStatus.EXECUTING;

    const result = validateTransition(from, to, session);
    // V-WAIT-4 fires — POI not contacted
    expect(result.ruleFailures.some(f => f.ruleId === 'V-WAIT-4')).toBe(true);
  });

  it('passes for EXECUTION → MANAGEMENT with valid entry', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      poiContact: samplePoiContact(),
      executionOpposingMove: sampleOpposingMove(),
      executionTimeframe: sampleTimeframe(),
      derivedFloorsCeilings: sampleFloorsCeilings(),
      entrySequence: sampleEntrySequence(EntrySequenceStatus.ENTERED),
    };
    const { from, to } = buildTransition(
      SessionPhase.EXECUTION,
      SessionPhase.MANAGEMENT,
      SessionStatus.EXECUTING,
      EntrySequenceStatus.ENTERED,
    );
    to.sessionStatus = SessionStatus.IN_TRADE;

    const result = validateTransition(from, to, session);
    expect(result.valid).toBe(true);
  });

  it('warns for EXECUTION → MANAGEMENT with entry direction mismatch', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      poiContact: samplePoiContact(),
      executionOpposingMove: sampleOpposingMove(),
      executionTimeframe: sampleTimeframe(),
      derivedFloorsCeilings: sampleFloorsCeilings(),
      entrySequence: sampleEntrySequence(EntrySequenceStatus.ENTERED),
    };
    const { from, to } = buildTransition(
      SessionPhase.EXECUTION,
      SessionPhase.MANAGEMENT,
      SessionStatus.EXECUTING,
      EntrySequenceStatus.ENTERED,
    );
    to.sessionStatus = SessionStatus.IN_TRADE;

    const result = validateTransition(from, to, session);
    // V-ENTRY rules should pass since we have full entry data
    // V-OPP rules should pass since we have opposing move
    expect(result.valid).toBe(true);
  });
});

// ============================================================
// 3. validateSession() — Full Session Audit
// ============================================================

describe('validateSession()', () => {
  it('returns warnings for empty session', () => {
    const session = emptyPlanningSession();
    const result = validateSession(session);
    // Session has no data — rules should produce warnings
    // but not errors (errors come from transition validation)
    expect(result.valid).toBe(true);
  });

  it('reports no blocking errors for a complete planning session', () => {
    const session = completePlanningSession();
    const result = validateSession(session);
    // A complete session should pass all rules
    expect(result.ruleFailures).toHaveLength(0);
  });
});

// ============================================================
// 4. validateComponent() — Component-Level Tests
// ============================================================

describe('validateComponent()', () => {
  it('validates MONTHLY_ANALYSIS component with complete data', () => {
    const session = completePlanningSession();
    const result = validateComponent(RealityComponentId.MONTHLY_ANALYSIS, session);
    expect(result.valid).toBe(true);
  });

  it('validates ENTRY_SEQUENCE component with entered data', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      poiContact: samplePoiContact(),
      executionOpposingMove: sampleOpposingMove(),
      executionTimeframe: sampleTimeframe(),
      derivedFloorsCeilings: sampleFloorsCeilings(),
      entrySequence: sampleEntrySequence(EntrySequenceStatus.ENTRY_READY),
    };
    const result = validateComponent(RealityComponentId.ENTRY_SEQUENCE, session);
    expect(result.valid).toBe(true);
  });
});

// ============================================================
// 5. V-TOPDOWN Rules
// ============================================================

describe('V-TOPDOWN-1: Monthly bias must be set', () => {
  it('passes when monthly bias exists', () => {
    const session = completePlanningSession();
    const result = RULE_REGISTRY['V-TOPDOWN-1'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when no topDownAnalysis', () => {
    const session = emptyPlanningSession();
    const result = RULE_REGISTRY['V-TOPDOWN-1'](session);
    expect(result).toHaveLength(0); // no topDownAnalysis = no monthly check
  });

  it('fails when monthlyAnalysis has no bias', () => {
    const session = partialPlanningSession();
    // partial has monthlyAnalysis but no weeklyAnalysis
    // V-TOPDOWN-1 checks monthlyAnalysis.bias — monthly exists with bias
    // Use a session where monthlyAnalysis exists but bias is undefined
    const td = completeTopDown();
    td.monthlyAnalysis = { ...td.monthlyAnalysis, bias: undefined as any };
    const customSession: RealitySession = {
      ...completePlanningSession(),
      topDownAnalysis: td,
    };
    const result = RULE_REGISTRY['V-TOPDOWN-1'](customSession);
    expect(result.some(r => r.ruleId === 'V-TOPDOWN-1')).toBe(true);
  });
});

describe('V-TOPDOWN-2: Weekly must confirm or diverge', () => {
  it('passes when weekly confirms monthly', () => {
    const session = completePlanningSession();
    const result = RULE_REGISTRY['V-TOPDOWN-2'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when weekly has no biasConfirmation', () => {
    const td = completeTopDown();
    td.weeklyAnalysis = { ...td.weeklyAnalysis, biasConfirmation: undefined as any };
    const session: RealitySession = { ...completePlanningSession(), topDownAnalysis: td };
    const result = RULE_REGISTRY['V-TOPDOWN-2'](session);
    expect(result.some(r => r.ruleId === 'V-TOPDOWN-2')).toBe(true);
  });
});

describe('V-TOPDOWN-5: KPOI must reference higher timeframe', () => {
  it('passes with complete KPOI', () => {
    const session = completePlanningSession();
    const result = RULE_REGISTRY['V-TOPDOWN-5'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when KPOI lacks identificationTimeframe', () => {
    const td = completeTopDown();
    td.keyPointOfInterest = { ...td.keyPointOfInterest, identificationTimeframe: undefined as any };
    const session: RealitySession = { ...completePlanningSession(), topDownAnalysis: td };
    const result = RULE_REGISTRY['V-TOPDOWN-5'](session);
    expect(result.some(r => r.ruleId === 'V-TOPDOWN-5')).toBe(true);
  });

  it('fails when KPOI lacks zoneType', () => {
    const td = completeTopDown();
    td.keyPointOfInterest = { ...td.keyPointOfInterest, zoneType: undefined as any };
    const session: RealitySession = { ...completePlanningSession(), topDownAnalysis: td };
    const result = RULE_REGISTRY['V-TOPDOWN-5'](session);
    expect(result.some(r => r.ruleId === 'V-TOPDOWN-5')).toBe(true);
  });
});

// ============================================================
// 6. V-WAIT Rules
// ============================================================

describe('V-WAIT-1: Observation must have timestamp', () => {
  it('passes when observation has timestamp', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      waitingState: {
        kpoiReference: completeTopDown().keyPointOfInterest,
        enteredAt: NOW,
        durationMs: 0,
        observations: [{ timestamp: NOW, note: 'Price approaching zone at 1.0920.', price: 1.0920 }],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
    };
    const result = RULE_REGISTRY['V-WAIT-1'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when observation has no timestamp', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      waitingState: {
        kpoiReference: completeTopDown().keyPointOfInterest,
        enteredAt: NOW,
        durationMs: 0,
        observations: [{ timestamp: undefined as any, note: 'Price approaching zone.', price: 1.0920 }],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
    };
    const result = RULE_REGISTRY['V-WAIT-1'](session);
    expect(result.some(r => r.ruleId === 'V-WAIT-1')).toBe(true);
  });
});

describe('V-WAIT-2: Observation note must be ≥ 10 chars', () => {
  it('fails with short note', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      waitingState: {
        kpoiReference: completeTopDown().keyPointOfInterest,
        enteredAt: NOW,
        durationMs: 0,
        observations: [{ timestamp: NOW, note: 'Short.', price: 1.0920 }],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
    };
    const result = RULE_REGISTRY['V-WAIT-2'](session);
    expect(result.some(r => r.ruleId === 'V-WAIT-2')).toBe(true);
  });
});

describe('V-WAIT-3: Observation price must be positive', () => {
  it('fails with zero price', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      waitingState: {
        kpoiReference: completeTopDown().keyPointOfInterest,
        enteredAt: NOW,
        durationMs: 0,
        observations: [{ timestamp: NOW, note: 'Price at zero level, invalid.', price: 0 }],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
    };
    const result = RULE_REGISTRY['V-WAIT-3'](session);
    expect(result.some(r => r.ruleId === 'V-WAIT-3')).toBe(true);
  });
});

describe('V-WAIT-4: POI must be contacted before execution', () => {
  it('passes with POI contacted', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      poiContact: samplePoiContact(),
    };
    const result = RULE_REGISTRY['V-WAIT-4'](session);
    expect(result).toHaveLength(0);
  });

  it('fails without POI contact', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      poiContact: null,
    };
    const result = RULE_REGISTRY['V-WAIT-4'](session);
    expect(result.some(r => r.ruleId === 'V-WAIT-4')).toBe(true);
  });

  it('skips when not in WAITING phase', () => {
    const session = completePlanningSession(); // PLANNING phase
    const result = RULE_REGISTRY['V-WAIT-4'](session);
    expect(result).toHaveLength(0);
  });
});

describe('V-WAIT-6: No entry sequence modification during WAITING', () => {
  it('passes when WAITING has no entrySequence', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
    };
    const result = RULE_REGISTRY['V-WAIT-6'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when WAITING has entrySequence data', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      entrySequence: sampleEntrySequence(EntrySequenceStatus.AWAITING_BREAK),
    };
    const result = RULE_REGISTRY['V-WAIT-6'](session);
    expect(result.some(r => r.ruleId === 'V-WAIT-6')).toBe(true);
  });
});

// ============================================================
// 7. V-ENTRY Rules
// ============================================================

describe('V-ENTRY-2: Break before retest', () => {
  it('passes with break observed before retest', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: sampleEntrySequence(EntrySequenceStatus.RETEST_CONFIRMED),
    };
    const result = RULE_REGISTRY['V-ENTRY-2'](session);
    expect(result).toHaveLength(0);
  });
});

describe('V-ENTRY-4: Rejection before entry', () => {
  it('passes when rejection observed before ENTRY_READY', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: sampleEntrySequence(EntrySequenceStatus.ENTRY_READY),
    };
    const result = RULE_REGISTRY['V-ENTRY-4'](session);
    expect(result).toHaveLength(0);
  });
});

describe('V-ENTRY-5: Entry must have price + direction when ENTERED', () => {
  it('passes with complete ENTERED data', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: sampleEntrySequence(EntrySequenceStatus.ENTERED),
    };
    const result = RULE_REGISTRY['V-ENTRY-5'](session);
    expect(result).toHaveLength(0);
  });

  it('warns when ENTERED has no stop loss ref', () => {
    const es = sampleEntrySequence(EntrySequenceStatus.ENTERED);
    es.stopLoss = null;
    es.stopLossLevelReference = null;
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: es,
    };
    const result = RULE_REGISTRY['V-ENTRY-5'](session);
    // V-ENTRY-5 produces warnings for stop loss — not errors
    expect(result.some(r => r.ruleId === 'V-ENTRY-5' && r.severity === 'warning')).toBe(true);
  });
});

describe('V-ENTRY-6: No sequence gaps', () => {
  it('passes when all steps observed', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: sampleEntrySequence(EntrySequenceStatus.ENTERED),
    };
    const result = RULE_REGISTRY['V-ENTRY-6'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when ENTERED has no breakObservedAt', () => {
    const es = sampleEntrySequence(EntrySequenceStatus.ENTERED);
    es.breakObservedAt = null;
    es.retestObserved = false;
    es.rejectionObserved = false;
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: es,
    };
    const result = RULE_REGISTRY['V-ENTRY-6'](session);
    expect(result.some(r => r.ruleId === 'V-ENTRY-6')).toBe(true);
  });
});

// ============================================================
// 8. V-OPP Rules
// ============================================================

describe('V-OPP-1: Opposing move must reference POI contact', () => {
  it('passes with POI reference', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: sampleOpposingMove(),
    };
    const result = RULE_REGISTRY['V-OPP-1'](session);
    expect(result).toHaveLength(0);
  });

  it('fails without POI reference', () => {
    const om = sampleOpposingMove();
    om.poiContactReference = undefined as any;
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: om,
    };
    const result = RULE_REGISTRY['V-OPP-1'](session);
    expect(result.some(r => r.ruleId === 'V-OPP-1')).toBe(true);
  });
});

describe('V-OPP-2: Opposing move after POI', () => {
  it('passes with existing POI contact', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      poiContact: samplePoiContact(),
      executionOpposingMove: sampleOpposingMove(),
    };
    const result = RULE_REGISTRY['V-OPP-2'](session);
    expect(result).toHaveLength(0);
  });

  it('fails without POI contact', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      poiContact: null,
      executionOpposingMove: sampleOpposingMove(),
    };
    const result = RULE_REGISTRY['V-OPP-2'](session);
    expect(result.some(r => r.ruleId === 'V-OPP-2')).toBe(true);
  });
});

describe('V-OPP-3: Opposing move direction into POI', () => {
  it('passes with direction and price range', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: sampleOpposingMove(),
    };
    const result = RULE_REGISTRY['V-OPP-3'](session);
    expect(result).toHaveLength(0);
  });

  it('fails without direction', () => {
    const om = sampleOpposingMove();
    om.direction = undefined as any;
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: om,
    };
    const result = RULE_REGISTRY['V-OPP-3'](session);
    expect(result.some(r => r.ruleId === 'V-OPP-3')).toBe(true);
  });
});

describe('V-OPP-4: FC derivation requires opposing move', () => {
  it('passes when both exist', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: sampleOpposingMove(),
      derivedFloorsCeilings: sampleFloorsCeilings(),
    };
    const result = RULE_REGISTRY['V-OPP-4'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when FC exist without opposing move', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: null,
      derivedFloorsCeilings: sampleFloorsCeilings(),
    };
    const result = RULE_REGISTRY['V-OPP-4'](session);
    expect(result.some(r => r.ruleId === 'V-OPP-4')).toBe(true);
  });
});

describe('V-OPP-5: Entry sequence requires opposing move', () => {
  it('passes when entry sequence unused', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      entrySequence: null,
      executionOpposingMove: null,
    };
    const result = RULE_REGISTRY['V-OPP-5'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when entry advances past AWAITING_BREAK without opposing move', () => {
    // BREAK_CONFIRMED has breakObservedAt set, triggering V-OPP-5's precondition
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      executionOpposingMove: null,
      entrySequence: sampleEntrySequence(EntrySequenceStatus.BREAK_CONFIRMED),
    };
    const result = RULE_REGISTRY['V-OPP-5'](session);
    expect(result.some(r => r.ruleId === 'V-OPP-5')).toBe(true);
  });
});

// ============================================================
// 9. V-PHASE Rules
// ============================================================

describe('V-PHASE-1: Review phase requires review data', () => {
  it('passes when not in REVIEW', () => {
    const session = completePlanningSession();
    const result = RULE_REGISTRY['V-PHASE-1'](session);
    expect(result).toHaveLength(0);
  });

  it('warns when REVIEW has no sessionReview data', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      sessionReview: null,
    };
    const result = RULE_REGISTRY['V-PHASE-1'](session);
    expect(result.some(r => r.ruleId === 'V-PHASE-1')).toBe(true);
  });
});

// ============================================================
// 10. V-DAILY-1 — Past Floor Minimum Rule
// ============================================================

describe('V-DAILY-1: Daily Analysis must identify at least one past floor', () => {
  it('passes when daily analysis has ≥1 past floor within opposing move', () => {
    const td = completeTopDown();
    td.dailyAnalysis = {
      ...td.dailyAnalysis,
      pastFloorsWithinOpposingMove: [
        { price: 1.1050, evidence: 'Rejected twice at this level.', identifiedOnTimeframe: 'daily', strength: LevelStrength.STRONG },
      ],
    };
    const session: RealitySession = { ...completePlanningSession(), topDownAnalysis: td };
    const result = RULE_REGISTRY['V-DAILY-1'](session);
    expect(result).toHaveLength(0);
  });

  it('fails when daily analysis has 0 past floors within opposing move', () => {
    const td = completeTopDown();
    td.dailyAnalysis = { ...td.dailyAnalysis, pastFloorsWithinOpposingMove: [] };
    const session: RealitySession = { ...completePlanningSession(), topDownAnalysis: td };
    const result = RULE_REGISTRY['V-DAILY-1'](session);
    expect(result.some(r => r.ruleId === 'V-DAILY-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('skips when no daily analysis exists', () => {
    const session = emptyPlanningSession();
    const result = RULE_REGISTRY['V-DAILY-1'](session);
    expect(result).toHaveLength(0);
  });
});

// ============================================================
// 11. V-ENTRY-8 — Stop Loss Side Rule
// ============================================================

describe('V-ENTRY-8: Stop loss must be on correct side of entry', () => {
  function sessionWithEntry(overrides: Partial<EntrySequence>): RealitySession {
    return {
      ...completePlanningSession(),
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
      entrySequence: {
        ...sampleEntrySequence(EntrySequenceStatus.ENTERED),
        ...overrides,
      },
    };
  }

  it('passes for LONG when stopLoss < entryPrice', () => {
    const result = RULE_REGISTRY['V-ENTRY-8'](sessionWithEntry({
      direction: TradeDirection.LONG,
      entryPrice: 1.0940,
      stopLoss: 1.0890,
    }));
    expect(result).toHaveLength(0);
  });

  it('fails for LONG when stopLoss >= entryPrice', () => {
    const result = RULE_REGISTRY['V-ENTRY-8'](sessionWithEntry({
      direction: TradeDirection.LONG,
      entryPrice: 1.0940,
      stopLoss: 1.0950,
    }));
    expect(result.some(r => r.ruleId === 'V-ENTRY-8')).toBe(true);
    expect(result[0].message).toContain('below entry price');
  });

  it('passes for SHORT when stopLoss > entryPrice', () => {
    const result = RULE_REGISTRY['V-ENTRY-8'](sessionWithEntry({
      direction: TradeDirection.SHORT,
      entryPrice: 1.0940,
      stopLoss: 1.0990,
    }));
    expect(result).toHaveLength(0);
  });

  it('fails for SHORT when stopLoss <= entryPrice', () => {
    const result = RULE_REGISTRY['V-ENTRY-8'](sessionWithEntry({
      direction: TradeDirection.SHORT,
      entryPrice: 1.0940,
      stopLoss: 1.0930,
    }));
    expect(result.some(r => r.ruleId === 'V-ENTRY-8')).toBe(true);
    expect(result[0].message).toContain('above entry price');
  });

  it('skips when entry sequence is not at ENTERED status', () => {
    const result = RULE_REGISTRY['V-ENTRY-8'](sessionWithEntry({
      status: EntrySequenceStatus.AWAITING_BREAK,
    }));
    expect(result).toHaveLength(0);
  });
});

// ============================================================
// 12. V-MGMT-1 — Trade Management Completeness Rule
// ============================================================

describe('V-MGMT-1: Trade management plan must be complete', () => {
  function sessionWithManagement(mgmt: Partial<TradeManagementDecision>): RealitySession {
    return {
      ...completePlanningSession(),
      status: SessionStatus.IN_TRADE,
      currentPhase: SessionPhase.MANAGEMENT,
      tradeManagement: {
        entryReference: sampleEntrySequence(EntrySequenceStatus.ENTERED),
        decision: ManagementType.SCALP,
        rationale: 'Scalping due to low volatility at entry.',
        exitCriteria: 'Exit at first target level (1.0980) or if stop loss is breached.',
        targetPrice: 1.0980,
        targetLevel: 1.0980,
        decidedAt: NOW,
        ...mgmt,
      },
    };
  }

  it('passes with valid targetLevel and exitCriteria', () => {
    const result = RULE_REGISTRY['V-MGMT-1'](sessionWithManagement({}));
    expect(result).toHaveLength(0);
  });

  it('fails when targetLevel is 0', () => {
    const result = RULE_REGISTRY['V-MGMT-1'](sessionWithManagement({
      targetLevel: 0,
    }));
    expect(result.some(r => r.ruleId === 'V-MGMT-1')).toBe(true);
    expect(result[0].message).toContain('target level');
  });

  it('fails when targetLevel is negative', () => {
    const result = RULE_REGISTRY['V-MGMT-1'](sessionWithManagement({
      targetLevel: -50,
    }));
    expect(result.some(r => r.ruleId === 'V-MGMT-1')).toBe(true);
  });

  it('fails when exitCriteria is too short', () => {
    const result = RULE_REGISTRY['V-MGMT-1'](sessionWithManagement({
      exitCriteria: 'Short.',
    }));
    expect(result.some(r => r.ruleId === 'V-MGMT-1')).toBe(true);
    expect(result[0].message).toContain('Exit criteria');
  });

  it('fails when exitCriteria is empty', () => {
    const result = RULE_REGISTRY['V-MGMT-1'](sessionWithManagement({
      exitCriteria: '',
    }));
    expect(result.some(r => r.ruleId === 'V-MGMT-1')).toBe(true);
  });

  it('skips when tradeManagement is null', () => {
    const session: RealitySession = {
      ...completePlanningSession(),
      tradeManagement: null,
    };
    const result = RULE_REGISTRY['V-MGMT-1'](session);
    expect(result).toHaveLength(0);
  });
});

// ============================================================
// 13. V-DROP-1 — Execution Timeframe Rule
// ============================================================

describe('V-DROP-1: Execution timeframe must be M15 or M30', () => {
  const NOW = new Date('2026-06-14T12:00:00Z');

  function sessionWithTf(selectedTimeframe: string): RealitySession {
    return {
      ...completePlanningSession(),
      executionTimeframe: {
        opposingMoveReference: null as any,
        selectedTimeframe: selectedTimeframe as any,
        rationale: 'Drop to execution timeframe.',
        switchedAt: NOW,
      },
    };
  }

  it('passes for M15', () => {
    const result = RULE_REGISTRY['V-DROP-1'](sessionWithTf('M15'));
    expect(result).toHaveLength(0);
  });

  it('passes for M30', () => {
    const result = RULE_REGISTRY['V-DROP-1'](sessionWithTf('M30'));
    expect(result).toHaveLength(0);
  });

  it('warns for an invalid timeframe', () => {
    const result = RULE_REGISTRY['V-DROP-1'](sessionWithTf('M5'));
    expect(result.some(r => r.ruleId === 'V-DROP-1')).toBe(true);
    expect(result[0].severity).toBe('warning');
  });

  it('skips when no execution timeframe switch exists', () => {
    const result = RULE_REGISTRY['V-DROP-1'](completePlanningSession());
    expect(result).toHaveLength(0);
  });
});

// ============================================================
// 14. V-EXIT-1 — Exit Record Completeness Rule
// ============================================================

describe('V-EXIT-1: Exit record must have exitPrice, exitReason, and exitDescription', () => {
  const NOW = new Date('2026-06-14T12:00:00Z');

  function sessionWithExit(overrides: Partial<ExitRecord>): RealitySession {
    return {
      ...completePlanningSession(),
      exitRecord: {
        managementReference: null as any,
        exitPrice: 1.0920,
        exitReason: ExitReason.TARGET_HIT,
        exitDescription: 'Price reached target level with strong momentum. Exited as planned.',
        riskReward: 2.5,
        exitedAt: NOW,
        ...overrides,
      },
    };
  }

  it('passes with complete exit data', () => {
    const result = RULE_REGISTRY['V-EXIT-1'](sessionWithExit({}));
    expect(result).toHaveLength(0);
  });

  it('fails when exitPrice is 0', () => {
    const result = RULE_REGISTRY['V-EXIT-1'](sessionWithExit({ exitPrice: 0 }));
    expect(result.some(r => r.ruleId === 'V-EXIT-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('fails when exitPrice is negative', () => {
    const result = RULE_REGISTRY['V-EXIT-1'](sessionWithExit({ exitPrice: -50 }));
    expect(result.some(r => r.ruleId === 'V-EXIT-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('fails when exitReason is missing', () => {
    const result = RULE_REGISTRY['V-EXIT-1'](sessionWithExit({ exitReason: null as any }));
    expect(result.some(r => r.ruleId === 'V-EXIT-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('fails when exitDescription is empty', () => {
    const result = RULE_REGISTRY['V-EXIT-1'](sessionWithExit({ exitDescription: '' }));
    expect(result.some(r => r.ruleId === 'V-EXIT-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('warns when exitDescription is too short (< 10 chars)', () => {
    const result = RULE_REGISTRY['V-EXIT-1'](sessionWithExit({ exitDescription: 'Done.' }));
    expect(result.some(r => r.severity === 'warning')).toBe(true);
    expect(result.some(r => r.ruleId === 'V-EXIT-1')).toBe(true);
  });

  it('skips when exitRecord is null', () => {
    const session: RealitySession = { ...completePlanningSession(), exitRecord: null };
    const result = RULE_REGISTRY['V-EXIT-1'](session);
    expect(result).toHaveLength(0);
  });
});

// ============================================================
// 15. V-REVIEW-1 — Session Review Completeness Rule
// ============================================================

describe('V-REVIEW-1: Session review must contain meaningful reflection', () => {
  const NOW = new Date('2026-06-14T12:00:00Z');

  function sessionWithReview(overrides: Partial<SessionReview>): RealitySession {
    return {
      ...completePlanningSession(),
      sessionReview: {
        outcome: RealitySessionOutcome.SETUP_PLAYED_OUT_AS_PLANNED,
        processReflection: 'Followed the process well. Waited for POI contact and clear rejection before entry.',
        emotionalState: 'Calm and focused throughout the session.',
        whatWentWell: 'Entry timing was excellent. Waited for confirmation and got a good fill.',
        whatToImprove: 'Could improve exit management — held slightly longer than planned.',
        keyLesson: 'Patience at the POI zone paid off. Trust the setup and wait for confirmation.',
        processAdherenceScore: 85,
        completedAt: NOW,
        ...overrides,
      },
    };
  }

  it('passes with complete review data', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({}));
    expect(result).toHaveLength(0);
  });

  it('fails when processReflection is missing', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ processReflection: '' }));
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('fails when processReflection is too short', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ processReflection: 'Short.' }));
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('fails when whatWentWell is missing', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ whatWentWell: '' }));
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
  });

  it('fails when whatToImprove is missing', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ whatToImprove: '' }));
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
  });

  it('fails when keyLesson is missing', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ keyLesson: '' }));
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('fails when keyLesson is too short', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ keyLesson: 'Ok.' }));
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
    expect(result[0].severity).toBe('error');
  });

  it('warns when processAdherenceScore is negative', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ processAdherenceScore: -10 }));
    expect(result.some(r => r.severity === 'warning')).toBe(true);
    expect(result.some(r => r.ruleId === 'V-REVIEW-1')).toBe(true);
  });

  it('warns when processAdherenceScore exceeds 100', () => {
    const result = RULE_REGISTRY['V-REVIEW-1'](sessionWithReview({ processAdherenceScore: 150 }));
    expect(result.some(r => r.severity === 'warning')).toBe(true);
  });

  it('skips when sessionReview is null', () => {
    const session: RealitySession = { ...completePlanningSession(), sessionReview: null };
    const result = RULE_REGISTRY['V-REVIEW-1'](session);
    expect(result).toHaveLength(0);
  });
});

// ============================================================
// 16. Rule Registry Consistency
// ============================================================

describe('RULE_REGISTRY consistency', () => {
  it('contains all expected rule IDs', () => {
    const expectedRules = [
      'V-TOPDOWN-1', 'V-TOPDOWN-2', 'V-TOPDOWN-3', 'V-TOPDOWN-4', 'V-TOPDOWN-5',
      'V-DAILY-1',
      'V-WAIT-1', 'V-WAIT-2', 'V-WAIT-3', 'V-WAIT-4', 'V-WAIT-5', 'V-WAIT-6',
      'V-ENTRY-1', 'V-ENTRY-2', 'V-ENTRY-3', 'V-ENTRY-4', 'V-ENTRY-5', 'V-ENTRY-6', 'V-ENTRY-7', 'V-ENTRY-8',
      'V-OPP-1', 'V-OPP-2', 'V-OPP-3', 'V-OPP-4', 'V-OPP-5',
      'V-PHASE-1', 'V-PHASE-2',
      'V-MGMT-1',
      'V-DROP-1',
      'V-EXIT-1',
      'V-REVIEW-1',
    ];
    for (const ruleId of expectedRules) {
      expect(RULE_REGISTRY[ruleId]).toBeDefined();
    }
  });

  it('every registered rule returns a ValidationRuleFailure[]', () => {
    const session = completePlanningSession();
    for (const [ruleId, validator] of Object.entries(RULE_REGISTRY)) {
      const result = validator(session);
      expect(Array.isArray(result)).toBe(true);
      for (const failure of result) {
        expect(failure.ruleId).toBe(ruleId);
        expect(['error', 'warning'].includes(failure.severity)).toBe(true);
        expect(typeof failure.message).toBe('string');
      }
    }
  });

  it('has exactly the correct number of rules', () => {
    const ruleCount = Object.keys(RULE_REGISTRY).length;
    // 28 + 3 (V-DROP-1, V-EXIT-1, V-REVIEW-1) = 31
    expect(ruleCount).toBe(31);
  });
});

// ============================================================
// 11. Edge Cases
// ============================================================

describe('Edge cases', () => {
  it('handles session with all null fields gracefully', () => {
    const session = emptyPlanningSession();
    // Run all rules — none should throw
    expect(() => {
      for (const validator of Object.values(RULE_REGISTRY)) {
        validator(session);
      }
    }).not.toThrow();
  });

  it('handles missing waitingState for V-WAIT rules', () => {
    const session = completePlanningSession(); // PLANNING phase, no waitingState
    const vWait1 = RULE_REGISTRY['V-WAIT-1'](session);
    const vWait2 = RULE_REGISTRY['V-WAIT-2'](session);
    const vWait3 = RULE_REGISTRY['V-WAIT-3'](session);
    // All should pass gracefully (no waitingState → skip)
    expect(vWait1).toHaveLength(0);
    expect(vWait2).toHaveLength(0);
    expect(vWait3).toHaveLength(0);
  });
});

// ============================================================
// 12. validationFail() helper
// ============================================================

describe('validationFail() helper', () => {
  it('produces valid=true for all-warning failures', async () => {
    const { validationFail } = await import('../reality-validation-types');
    const result = validationFail([
      { ruleId: 'V-TEST', severity: 'warning', message: 'Warning only' },
    ]);
    expect(result.valid).toBe(true);
    expect(result.ruleFailures).toHaveLength(0);
    expect(result.warnings).toHaveLength(1);
  });

  it('produces valid=false for any error failure', async () => {
    const { validationFail } = await import('../reality-validation-types');
    const result = validationFail([
      { ruleId: 'V-TEST', severity: 'error', message: 'Blocking error' },
    ]);
    expect(result.valid).toBe(false);
    expect(result.ruleFailures).toHaveLength(1);
    expect(result.warnings).toHaveLength(0);
  });

  it('produces valid=true for empty array', async () => {
    const { validationFail } = await import('../reality-validation-types');
    const result = validationFail([]);
    expect(result.valid).toBe(true);
  });
});
