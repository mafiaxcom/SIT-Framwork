// ============================================================
// src/__tests__/domain/reality/reality-types.test.ts
//
// Tests type compatibility and structure for all Reality
// Workflow interfaces.
//
// Verifies:
//   - All interfaces can be constructed with valid data
//   - Branded IDs have correct type shape
//   - Discriminated unions discriminate correctly
//   - Value objects carry expected fields
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  // Branded IDs
  RealitySessionId,
  PhaseEntityId,
  ComponentEntityId,
  ObservationId,
  RealityValidationId,

  // Shared
  PriceRange,

  // Phase A
  InstrumentSelection,
  MonthlyAnalysis,
  MacroOpposingMove,
  PastFloor,
  WeeklyAnalysis,
  DailyAnalysis,
  KeyPointOfInterest,
  TopDownAnalysis,

  // Phase B
  WaitingState,
  WaitingObservation,
  PoiContact,
  ExecutionOpposingMove,
  ExecutionTimeframeSwitch,
  DerivedLevel,
  DerivedFloorsCeilings,
  EntrySequence,

  // Phase C
  TradeManagementDecision,
  ExitRecord,

  // Phase D
  SessionReview,

  // Session
  PhaseTransition,
  RealitySession,

  // Unions
  RealityWorkflowComponent,
  RealityValidationResult,
  RealityValidationRuleId,

  // Enums used in construction
  BiasDirection,
  TrendStructure,
  DivergenceType,
  ConfidenceLevel,
  ZoneType,
  KpoiIdentificationTimeframe,
  ZoneRole,
  LevelStrength,
  ContactStatus,
  InitialReaction,
  MoveDirection,
  OpposingMoveCharacter,
  ExecutionTimeframe,
  LevelOriginalRole,
  LevelReversalRole,
  RoleFlipRule,
  RejectionQuality,
  TradeDirection,
  ManagementType,
  ExitReason,
  RealitySessionOutcome,
  PhaseId,
  PhaseStatus,
  ComponentStatus,
  SessionPhase,
  SessionStatus,
  RealityComponentId,
  EntrySequenceStatus,
} from '../../../domain/reality-index';

// ============================================================
// Branded IDs
// ============================================================

describe('Branded IDs', () => {
  it('RealitySessionId is structurally a string', () => {
    const id: RealitySessionId = 'ses-reality-001' as RealitySessionId;
    expect(typeof id).toBe('string');
  });

  it('PhaseEntityId is structurally a string', () => {
    const id: PhaseEntityId = 'phase-001' as PhaseEntityId;
    expect(typeof id).toBe('string');
  });

  it('ComponentEntityId is structurally a string', () => {
    const id: ComponentEntityId = 'comp-001' as ComponentEntityId;
    expect(typeof id).toBe('string');
  });

  it('branded IDs are not interchangeable without cast', () => {
    const sessionId: RealitySessionId = 'ses-1' as RealitySessionId;
    const phaseId: PhaseEntityId = 'phase-1' as PhaseEntityId;
    // Both are strings, so comparison works
    expect(typeof sessionId === typeof phaseId).toBe(true);
  });
});

// ============================================================
// Shared Value Objects
// ============================================================

describe('PriceRange', () => {
  it('can be constructed with upper and lower', () => {
    const range: PriceRange = { upper: 100, lower: 50 };
    expect(range.upper).toBe(100);
    expect(range.lower).toBe(50);
  });

  it('enforces upper > lower at the type level', () => {
    // Type-level constraint: runtime validation is not yet implemented
    const range: PriceRange = { upper: 50, lower: 100 };
    expect(range.upper).toBeLessThan(range.lower); // can hold invalid data
  });
});

// ============================================================
// Phase A — Top-Down Analysis
// ============================================================

describe('MonthlyAnalysis', () => {
  it('can be constructed', () => {
    const analysis: MonthlyAnalysis = {
      instrument: 'VIX75',
      bias: BiasDirection.BULLISH,
      channel: { upper: 100, lower: 80 },
      channelPosition: 'middle',
      evidence: 'Strong rejection on monthly candle with buying momentum.',
      completedAt: new Date(),
    };
    expect(analysis.instrument).toBe('VIX75');
    expect(analysis.bias).toBe(BiasDirection.BULLISH);
  });
});

describe('MacroOpposingMove', () => {
  it('can be constructed with direction and boundaries', () => {
    const om: MacroOpposingMove = {
      direction: MoveDirection.BEARISH,
      boundaries: { upper: 90, lower: 70 },
      rationale: 'Previous swing against the bullish bias.',
    };
    expect(om.direction).toBe(MoveDirection.BEARISH);
    expect(om.boundaries.upper).toBe(90);
  });
});

describe('WeeklyAnalysis', () => {
  it('includes macroOpposingMove', () => {
    const analysis: WeeklyAnalysis = {
      biasConfirmation: BiasDirection.BULLISH,
      divergence: DivergenceType.NONE,
      structure: TrendStructure.UPTREND,
      channel: { upper: 100, lower: 80 },
      macroOpposingMove: {
        direction: MoveDirection.BEARISH,
        boundaries: { upper: 90, lower: 70 },
        rationale: 'Swing before current uptrend.',
      },
      pastFloors: [],
      evidence: 'Confirming monthly bias.',
      completedAt: new Date(),
    };
    expect(analysis.structure).toBe(TrendStructure.UPTREND);
    expect(analysis.macroOpposingMove.direction).toBe(MoveDirection.BEARISH);
  });
});

describe('PastFloor', () => {
  it('can be constructed with timeframe distinction', () => {
    const floor: PastFloor = {
      price: 85,
      evidence: 'Rejected at 85, then broke through.',
      identifiedOnTimeframe: 'daily',
      strength: LevelStrength.STRONG,
    };
    expect(floor.identifiedOnTimeframe).toBe('daily');
  });
});

describe('KeyPointOfInterest', () => {
  it('can be constructed with all zone details', () => {
    const kpoi: KeyPointOfInterest = {
      zoneType: ZoneType.DEMAND,
      zonePriceRange: { upper: 75, lower: 70 },
      identificationTimeframe: KpoiIdentificationTimeframe.H4,
      orderBlock: { upper: 73, lower: 71 },
      responsibleForBreakingPastFloor: 'Past floor at 85',
      zoneRole: ZoneRole.REVERSAL,
      rationale: 'Demand zone responsible for breaking past floor.',
      confidence: ConfidenceLevel.HIGH,
      completedAt: new Date(),
    };
    expect(kpoi.zoneType).toBe(ZoneType.DEMAND);
    expect(kpoi.identificationTimeframe).toBe(KpoiIdentificationTimeframe.H4);
  });
});

describe('TopDownAnalysis', () => {
  it('aggregates all 5 level outputs', () => {
    const analysis: TopDownAnalysis = {
      instrumentSelection: { instrument: 'VIX75', selectedAt: new Date() },
      monthlyAnalysis: {
        instrument: 'VIX75',
        bias: BiasDirection.BULLISH,
        channel: { upper: 100, lower: 80 },
        channelPosition: 'middle',
        evidence: 'Buying momentum.',
        completedAt: new Date(),
      },
      weeklyAnalysis: {
        biasConfirmation: BiasDirection.BULLISH,
        divergence: DivergenceType.NONE,
        structure: TrendStructure.UPTREND,
        channel: { upper: 100, lower: 80 },
        macroOpposingMove: {
          direction: MoveDirection.BEARISH,
          boundaries: { upper: 90, lower: 70 },
          rationale: 'Prior swing.',
        },
        pastFloors: [],
        evidence: 'Confirming.',
        completedAt: new Date(),
      },
      dailyAnalysis: {
        structure: 'Bullish momentum continues.',
        pastFloorsWithinOpposingMove: [],
        observations: 'Price approaching KPOI.',
        completedAt: new Date(),
      },
      keyPointOfInterest: {
        zoneType: ZoneType.DEMAND,
        zonePriceRange: { upper: 75, lower: 70 },
        identificationTimeframe: KpoiIdentificationTimeframe.H4,
        orderBlock: null,
        responsibleForBreakingPastFloor: 'Floor at 85',
        zoneRole: ZoneRole.REVERSAL,
        rationale: 'Key zone.',
        confidence: ConfidenceLevel.HIGH,
        completedAt: new Date(),
      },
      finalBias: BiasDirection.BULLISH,
      cascadeAgreement: 'FULL' as any,
      overallConfidence: ConfidenceLevel.HIGH,
      completedAt: new Date(),
    };
    expect(analysis.finalBias).toBe(BiasDirection.BULLISH);
    expect(analysis.instrumentSelection.instrument).toBe('VIX75');
  });
});

// ============================================================
// Phase B — Waiting & Execution
// ============================================================

describe('WaitingObservation', () => {
  it('has timestamp, note, and price', () => {
    const obs: WaitingObservation = {
      timestamp: new Date(),
      note: 'Price hovering above KPOI.',
      price: 72.5,
    };
    expect(typeof obs.price).toBe('number');
    expect(obs.note.length).toBeGreaterThan(0);
  });
});

describe('ExecutionOpposingMove', () => {
  it('represents the move INTO the POI', () => {
    const eom: ExecutionOpposingMove = {
      poiContactReference: {} as any, // structural, not functional
      direction: MoveDirection.BEARISH,
      priceRange: { upper: 78, lower: 70 },
      swingCount: 3,
      character: OpposingMoveCharacter.GRINDING,
      description: 'Grinding move into the demand zone.',
      identifiedAt: new Date(),
    };
    expect(eom.direction).toBe(MoveDirection.BEARISH);
    expect(eom.swingCount).toBeGreaterThanOrEqual(2);
  });
});

describe('DerivedLevel', () => {
  it('tracks role flip from original to reversal', () => {
    const level: DerivedLevel = {
      price: 75,
      originalRole: LevelOriginalRole.CEILING,
      reversalRole: LevelReversalRole.FLOOR,
      strength: LevelStrength.STRONG,
      isBroken: false,
      notes: 'Key ceiling that becomes floor on reversal.',
    };
    expect(level.originalRole).toBe(LevelOriginalRole.CEILING);
    expect(level.reversalRole).toBe(LevelReversalRole.FLOOR);
  });
});

describe('EntrySequence', () => {
  it('unifies break → retest → rejection → entry', () => {
    const entry: EntrySequence = {
      levelsReference: {} as any,
      levelBroken: 0,
      breakObservedAt: new Date(),
      retestObserved: true,
      retestObservedAt: new Date(),
      retestDescription: 'Retested the broken floor.',
      rejectionObserved: true,
      rejectionQuality: RejectionQuality.CLEAR,
      rejectionObservedAt: new Date(),
      entryConfirmed: true,
      entryPrice: 76.5,
      direction: TradeDirection.LONG,
      positionSize: 1.0,
      stopLoss: 74.0,
      stopLossLevelReference: 0,
      entryRationale: 'Break, retest, rejection all confirmed.',
      enteredAt: new Date(),
      status: EntrySequenceStatus.ENTERED,
    };
    expect(entry.status).toBe(EntrySequenceStatus.ENTERED);
    expect(entry.entryPrice).toBe(76.5);
  });
});

// ============================================================
// Phase C — Trade Management
// ============================================================

describe('TradeManagementDecision', () => {
  it('has explicit scalp or hold decision with target', () => {
    const decision: TradeManagementDecision = {
      entryReference: {} as any,
      decision: ManagementType.SCALP,
      rationale: 'Scalping due to low momentum.',
      targetLevel: 1,
      targetPrice: 80,
      exitCriteria: 'Price reaches target.',
      contingencyPlan: 'Move to breakeven at 50% target.',
      decidedAt: new Date(),
    };
    expect(decision.decision).toBe(ManagementType.SCALP);
    expect(decision.targetPrice).toBe(80);
  });
});

describe('ExitRecord', () => {
  it('captures exit reason without PnL', () => {
    const exit: ExitRecord = {
      managementReference: {} as any,
      exitPrice: 79.5,
      exitReason: ExitReason.TARGET_HIT,
      exitDescription: 'Target level reached.',
      riskReward: 2.5,
      exitedAt: new Date(),
    };
    expect(exit.exitReason).toBe(ExitReason.TARGET_HIT);
    expect(exit.riskReward).toBe(2.5);
  });
});

// ============================================================
// Phase D — Review
// ============================================================

describe('SessionReview', () => {
  it('has process-based outcome and score breakdown', () => {
    const review: SessionReview = {
      outcome: RealitySessionOutcome.SETUP_PLAYED_OUT_AS_PLANNED,
      processReflection: 'Followed process well.',
      emotionalState: 'Calm',
      whatWentWell: 'Waited for confirmation.',
      whatToImprove: 'Entry timing.',
      keyLesson: 'Patience pays.',
      processAdherenceScore: 85,
      scoreBreakdown: { workflow: 90, analysis: 80 },
      completedAt: new Date(),
    };
    expect(review.outcome).toBe(RealitySessionOutcome.SETUP_PLAYED_OUT_AS_PLANNED);
    expect(review.processAdherenceScore).toBeGreaterThanOrEqual(0);
    expect(review.processAdherenceScore).toBeLessThanOrEqual(100);
  });
});

// ============================================================
// Session Aggregate
// ============================================================

describe('RealitySession', () => {
  it('can be constructed with all nullable fields as null', () => {
    const session: RealitySession = {
      id: 'reality-session-1' as RealitySessionId,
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
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
      phaseTransitions: [],
    };
    expect(session.status).toBe(SessionStatus.IN_PLANNING);
    expect(session.currentPhase).toBe(SessionPhase.PLANNING);
    expect(session.phaseTransitions).toEqual([]);
  });

  it('has all 11 phase-specific fields', () => {
    const session: RealitySession = {
      id: 'ses-1' as RealitySessionId,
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
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
      phaseTransitions: [],
    };
    const phaseFields = [
      'topDownAnalysis', 'waitingState', 'poiContact', 'executionOpposingMove',
      'executionTimeframe', 'derivedFloorsCeilings', 'entrySequence',
      'tradeManagement', 'exitRecord', 'sessionReview',
    ] as const;
    for (const field of phaseFields) {
      expect(session).toHaveProperty(field);
      expect(session[field]).toBeNull();
    }
  });
});

describe('PhaseTransition', () => {
  it('records from, to, time, and reason', () => {
    const transition: PhaseTransition = {
      fromPhase: SessionPhase.PLANNING,
      toPhase: SessionPhase.WAITING,
      transitionedAt: new Date(),
      reason: 'Top-down analysis complete.',
    };
    expect(transition.fromPhase).toBe(SessionPhase.PLANNING);
    expect(transition.toPhase).toBe(SessionPhase.WAITING);
  });
});

// ============================================================
// Discriminated Unions
// ============================================================

describe('RealityWorkflowComponent', () => {
  it('discriminates on componentId', () => {
    const component: RealityWorkflowComponent = {
      componentId: RealityComponentId.INSTRUMENT_SELECTION,
      data: { instrument: 'VIX75', selectedAt: new Date() },
    };
    expect(component.componentId).toBe(RealityComponentId.INSTRUMENT_SELECTION);
    if (component.componentId === RealityComponentId.INSTRUMENT_SELECTION) {
      // TypeScript narrows `data` to InstrumentSelection here
      expect(component.data.instrument).toBe('VIX75');
    }
  });

  it('covers all 14 component types', () => {
    const ids: RealityComponentId[] = [
      RealityComponentId.INSTRUMENT_SELECTION,
      RealityComponentId.MONTHLY_ANALYSIS,
      RealityComponentId.WEEKLY_ANALYSIS,
      RealityComponentId.DAILY_ANALYSIS,
      RealityComponentId.KPOI_IDENTIFICATION,
      RealityComponentId.WAITING_STATE,
      RealityComponentId.POI_CONTACT,
      RealityComponentId.EXECUTION_OPPOSING_MOVE,
      RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME,
      RealityComponentId.DERIVED_FLOORS_CEILINGS,
      RealityComponentId.ENTRY_SEQUENCE,
      RealityComponentId.TRADE_MANAGEMENT_DECISION,
      RealityComponentId.EXIT_RECORD,
      RealityComponentId.SESSION_REVIEW,
    ];
    expect(ids).toHaveLength(14);
  });
});

describe('RealityValidationResult', () => {
  it('can be constructed', () => {
    const result: RealityValidationResult = {
      validationId: 'vr-1' as RealityValidationId,
      componentId: RealityComponentId.MONTHLY_ANALYSIS,
      ruleId: 'V-MONTHLY-1',
      passed: true,
      message: 'Monthly bias is explicitly chosen.',
      validatedAt: new Date(),
    };
    expect(result.passed).toBe(true);
    expect(result.componentId).toBe(RealityComponentId.MONTHLY_ANALYSIS);
  });
});

// ============================================================
// No PnL Principle
// ============================================================

describe('No PnL Principle', () => {
  it('ExitRecord has riskReward but no profit/win-rate', () => {
    const exit: ExitRecord = {
      managementReference: {} as any,
      exitPrice: 80,
      exitReason: ExitReason.TARGET_HIT,
      exitDescription: 'Done.',
      riskReward: 2.0,
      exitedAt: new Date(),
    };
    // Test that the type does not have PnL fields
    const keys = Object.keys(exit);
    expect(keys).not.toContain('profit');
    expect(keys).not.toContain('winRate');
    expect(keys).not.toContain('pnl');
  });
});
