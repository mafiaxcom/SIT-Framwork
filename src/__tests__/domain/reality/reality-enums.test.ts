// ============================================================
// src/__tests__/domain/reality/reality-enums.test.ts
//
// Tests enum integrity for all Reality Workflow enums.
//
// Verifies:
//   - All enums have expected members
//   - All enum values are string values (not numeric)
//   - Enum member count matches expectations
//   - Key enum values match the domain specification
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  // Workflow Structure
  PhaseId,
  PhaseStatus,
  ComponentStatus,
  WaitingStatus,
  EntrySequenceStatus,
  RealityComponentId,

  // Analysis
  BiasDirection,
  TrendStructure,
  DivergenceType,
  ConfidenceLevel,
  ZoneType,
  KpoiIdentificationTimeframe,
  ZoneRole,
  CascadeAgreement,
  LevelStrength,

  // Execution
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

  // Management
  ManagementType,
  ExitReason,

  // Review
  RealitySessionOutcome,

  // Session
  SessionPhase,
  SessionStatus,

  // Validation
  RealityValidationSeverity,
} from '../../../domain/reality-index';

// ============================================================
// Helper: verify every enum member is a string value
// ============================================================

function expectStringEnum<T extends Record<string, string>>(
  enumObj: T,
  expectedKeys: string[],
) {
  const keys = Object.keys(enumObj).filter((k) => isNaN(Number(k)));
  expect(keys.sort()).toEqual([...expectedKeys].sort());
  for (const key of keys) {
    expect(typeof enumObj[key]).toBe('string');
    expect(enumObj[key]).toBe(key); // key === value for string enums
  }
}

// ============================================================
// Workflow Structure
// ============================================================

describe('PhaseId', () => {
  it('has exactly 5 phases', () => {
    expect(Object.keys(PhaseId).filter((k) => isNaN(Number(k)))).toHaveLength(5);
  });

  it('includes all expected phases', () => {
    expect(PhaseId.PLANNING).toBe('PLANNING');
    expect(PhaseId.WAITING).toBe('WAITING');
    expect(PhaseId.EXECUTION).toBe('EXECUTION');
    expect(PhaseId.MANAGEMENT).toBe('MANAGEMENT');
    expect(PhaseId.REVIEW).toBe('REVIEW');
  });
});

describe('PhaseStatus', () => {
  it('has exactly 5 status values', () => {
    expectStringEnum(PhaseStatus, [
      'LOCKED', 'AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'INVALIDATED',
    ]);
  });
});

describe('ComponentStatus', () => {
  it('has exactly 5 status values matching PhaseStatus lifecycle', () => {
    expectStringEnum(ComponentStatus, [
      'LOCKED', 'AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'INVALIDATED',
    ]);
  });
});

describe('WaitingStatus', () => {
  it('has exactly 4 status values', () => {
    expectStringEnum(WaitingStatus, [
      'WAITING_FOR_PRICE', 'PRICE_APPROACHING', 'AT_KPOI', 'REACTION_STARTED',
    ]);
  });
});

describe('EntrySequenceStatus', () => {
  it('has exactly 8 progression values (SKIPPED removed per audit B6)', () => {
    expectStringEnum(EntrySequenceStatus, [
      'AWAITING_BREAK',
      'BREAK_CONFIRMED',
      'AWAITING_RETEST',
      'RETEST_CONFIRMED',
      'AWAITING_REJECTION',
      'REJECTION_CONFIRMED',
      'ENTRY_READY',
      'ENTERED',
    ]);
  });

  it('progression order is correct', () => {
    const values = Object.keys(EntrySequenceStatus).filter((k) => isNaN(Number(k)));
    const awaitingBreakIndex = values.indexOf('AWAITING_BREAK');
    const breakConfirmedIndex = values.indexOf('BREAK_CONFIRMED');
    const enteredIndex = values.indexOf('ENTERED');

    expect(awaitingBreakIndex).toBeLessThan(breakConfirmedIndex);
    expect(breakConfirmedIndex).toBeLessThan(enteredIndex);
  });
});

describe('RealityComponentId', () => {
  it('has exactly 14 component identifiers', () => {
    const keys = Object.keys(RealityComponentId).filter((k) => isNaN(Number(k)));
    expect(keys).toHaveLength(14);
  });

  it('includes all expected components across all 5 phases', () => {
    expect(RealityComponentId.INSTRUMENT_SELECTION).toBe('INSTRUMENT_SELECTION');
    expect(RealityComponentId.MONTHLY_ANALYSIS).toBe('MONTHLY_ANALYSIS');
    expect(RealityComponentId.WEEKLY_ANALYSIS).toBe('WEEKLY_ANALYSIS');
    expect(RealityComponentId.DAILY_ANALYSIS).toBe('DAILY_ANALYSIS');
    expect(RealityComponentId.KPOI_IDENTIFICATION).toBe('KPOI_IDENTIFICATION');
    expect(RealityComponentId.WAITING_STATE).toBe('WAITING_STATE');
    expect(RealityComponentId.POI_CONTACT).toBe('POI_CONTACT');
    expect(RealityComponentId.EXECUTION_OPPOSING_MOVE).toBe('EXECUTION_OPPOSING_MOVE');
    expect(RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME).toBe('DROP_TO_EXECUTION_TIMEFRAME');
    expect(RealityComponentId.DERIVED_FLOORS_CEILINGS).toBe('DERIVED_FLOORS_CEILINGS');
    expect(RealityComponentId.ENTRY_SEQUENCE).toBe('ENTRY_SEQUENCE');
    expect(RealityComponentId.TRADE_MANAGEMENT_DECISION).toBe('TRADE_MANAGEMENT_DECISION');
    expect(RealityComponentId.EXIT_RECORD).toBe('EXIT_RECORD');
    expect(RealityComponentId.SESSION_REVIEW).toBe('SESSION_REVIEW');
  });
});

// ============================================================
// Analysis Enums
// ============================================================

describe('BiasDirection', () => {
  it('has 3 directions', () => {
    expectStringEnum(BiasDirection, ['BULLISH', 'BEARISH', 'SIDEWAYS']);
  });
});

describe('ConfidenceLevel', () => {
  it('has 3 levels', () => {
    expectStringEnum(ConfidenceLevel, ['HIGH', 'MEDIUM', 'LOW']);
  });
});

describe('TrendStructure', () => {
  it('has 3 structure types', () => {
    expectStringEnum(TrendStructure, ['UPTREND', 'DOWNTREND', 'RANGING']);
  });
});

describe('ZoneType', () => {
  it('has 2 zone types', () => {
    expectStringEnum(ZoneType, ['DEMAND', 'SUPPLY']);
  });
});

describe('KpoiIdentificationTimeframe', () => {
  it('has 4 timeframes within H4-H12 range', () => {
    expectStringEnum(KpoiIdentificationTimeframe, ['H4', 'H6', 'H8', 'H12']);
  });
});

// ============================================================
// Execution Enums
// ============================================================

describe('ContactStatus', () => {
  it('has 3 status values (APPROACHING removed per audit M4)', () => {
    expectStringEnum(ContactStatus, ['CONTACTED', 'NOT_YET', 'INVALIDATED']);
  });

  it('has INVALIDATED (not INVALIDATION like V1)', () => {
    expect(ContactStatus.INVALIDATED).toBe('INVALIDATED');
  });
});

describe('ExecutionTimeframe', () => {
  it('only allows M15 and M30', () => {
    expectStringEnum(ExecutionTimeframe, ['M15', 'M30']);
  });
});

describe('LevelOriginalRole and LevelReversalRole', () => {
  it('original role is ceiling or floor', () => {
    expectStringEnum(LevelOriginalRole, ['CEILING', 'FLOOR']);
  });

  it('reversal role flips to the opposite', () => {
    expectStringEnum(LevelReversalRole, ['FLOOR', 'CEILING']);
  });
});

describe('RoleFlipRule', () => {
  it('has 2 rules covering buy and sell setups', () => {
    expectStringEnum(RoleFlipRule, ['CEILINGS_BECOME_FLOORS', 'FLOORS_BECOME_CEILINGS']);
  });
});

describe('RejectionQuality', () => {
  it('has 3 quality levels', () => {
    expectStringEnum(RejectionQuality, ['CLEAR', 'MODERATE', 'UNCLEAR']);
  });
});

// ============================================================
// Management Enums
// ============================================================

describe('ManagementType', () => {
  it('has 2 decisions', () => {
    expectStringEnum(ManagementType, ['SCALP', 'HOLD']);
  });
});

describe('ExitReason', () => {
  it('has 4 reasons', () => {
    expectStringEnum(ExitReason, ['TARGET_HIT', 'STOP_LOSS_HIT', 'MANUAL_EXIT', 'TIME_EXIT']);
  });
});

// ============================================================
// Review Enums
// ============================================================

describe('RealitySessionOutcome', () => {
  it('has 5 process-based outcomes (no PnL)', () => {
    expectStringEnum(RealitySessionOutcome, [
      'SETUP_PLAYED_OUT_AS_PLANNED',
      'SETUP_DID_NOT_PLAY_OUT',
      'PROCESS_FOLLOWED_NO_TRADE',
      'SESSION_ABANDONED',
      'EARLY_EXIT',
    ]);
  });

  it('has no PnL-related outcomes', () => {
    const keys = Object.keys(RealitySessionOutcome);
    const hasPnLTerm = keys.some((k) => k.includes('PROFIT') || k.includes('LOSS') || k.includes('PNL'));
    expect(hasPnLTerm).toBe(false);
  });
});

// ============================================================
// Session Enums
// ============================================================

describe('SessionPhase', () => {
  it('has 5 phases matching PhaseId', () => {
    expectStringEnum(SessionPhase, ['PLANNING', 'WAITING', 'EXECUTION', 'MANAGEMENT', 'REVIEW']);
  });
});

describe('SessionStatus', () => {
  it('has 6 session statuses (REVIEWING added per audit M3)', () => {
    expectStringEnum(SessionStatus, [
      'IN_PLANNING', 'WAITING', 'EXECUTING', 'IN_TRADE', 'REVIEWING', 'COMPLETED',
    ]);
  });
});

// ============================================================
// Validation Enums
// ============================================================

describe('RealityValidationSeverity', () => {
  it('has 3 severity levels', () => {
    expectStringEnum(RealityValidationSeverity, ['ERROR', 'WARNING', 'INFO']);
  });
});
