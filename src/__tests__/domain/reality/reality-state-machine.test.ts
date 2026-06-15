// ============================================================
// src/__tests__/domain/reality/reality-state-machine.test.ts
//
// Tests the Reality Workflow state machine transition tables.
//
// Verifies:
//   - All legal transition tables are complete and correct
//   - Event-to-transition mapping covers all known events
//   - Phase-to-component mapping covers all 14 components
//   - Validation rule → component mapping is complete
//   - Phase-to-session-status mapping is correct
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  SessionStatus,
  SessionPhase,
  PhaseStatus,
  ComponentStatus,
  WaitingStatus,
  EntrySequenceStatus,
  RealityComponentId,
} from '../../../domain/reality-types';

import {
  LEGAL_SESSION_TRANSITIONS,
  LEGAL_PHASE_TRANSITIONS,
  LEGAL_COMPONENT_TRANSITIONS,
  LEGAL_WAITING_TRANSITIONS,
  LEGAL_ENTRY_TRANSITIONS,
  LEGAL_PHASE_TO_PHASE_TRANSITIONS,
  PHASE_COMPONENT_ORDER,
  EVENT_SESSION_TRANSITIONS,
  VALIDATION_RULE_COMPONENT,
  PHASE_TO_SESSION_STATUS,
} from '../../../domain/reality-state-machine';

// ============================================================
// 1. Session Transition Table
// ============================================================

describe('LEGAL_SESSION_TRANSITIONS', () => {
  it('IN_PLANNING can transition to WAITING or COMPLETED', () => {
    const next = LEGAL_SESSION_TRANSITIONS.get(SessionStatus.IN_PLANNING);
    expect(next).toBeDefined();
    expect(next).toContain(SessionStatus.WAITING);
    expect(next).toContain(SessionStatus.COMPLETED);
    expect(next).toHaveLength(2);
  });

  it('WAITING can transition to EXECUTING, IN_PLANNING (invalidation), or COMPLETED', () => {
    const next = LEGAL_SESSION_TRANSITIONS.get(SessionStatus.WAITING);
    expect(next).toBeDefined();
    expect(next).toContain(SessionStatus.EXECUTING);
    expect(next).toContain(SessionStatus.IN_PLANNING);
    expect(next).toContain(SessionStatus.COMPLETED);
    expect(next).toHaveLength(3);
  });

  it('EXECUTING can transition to IN_TRADE, WAITING (round-trip), REVIEWING, or COMPLETED', () => {
    const next = LEGAL_SESSION_TRANSITIONS.get(SessionStatus.EXECUTING);
    expect(next).toBeDefined();
    expect(next).toContain(SessionStatus.IN_TRADE);
    expect(next).toContain(SessionStatus.WAITING);
    expect(next).toContain(SessionStatus.REVIEWING);
    expect(next).toContain(SessionStatus.COMPLETED);
    expect(next).toHaveLength(4);
  });

  it('IN_TRADE can only transition to REVIEWING (per audit M3)', () => {
    const next = LEGAL_SESSION_TRANSITIONS.get(SessionStatus.IN_TRADE);
    expect(next).toBeDefined();
    expect(next).toContain(SessionStatus.REVIEWING);
    expect(next).toHaveLength(1);
  });

  it('COMPLETED is terminal — not present as source', () => {
    const completed = LEGAL_SESSION_TRANSITIONS.get(SessionStatus.COMPLETED);
    expect(completed).toBeUndefined();
  });

  it('covers exactly 5 non-terminal session statuses (REVIEWING added per audit M3)', () => {
    expect(LEGAL_SESSION_TRANSITIONS.size).toBe(5);
  });
});

// ============================================================
// 2. Phase & Component Transition Tables
// ============================================================

describe('LEGAL_PHASE_TRANSITIONS (and COMPONENT mirror)', () => {
  it('has exactly 5 source states matching PhaseStatus lifecycle', () => {
    expect(LEGAL_PHASE_TRANSITIONS.size).toBe(5);
  });

  it('LOCKED → AVAILABLE', () => {
    expect(LEGAL_PHASE_TRANSITIONS.get(PhaseStatus.LOCKED)).toEqual([PhaseStatus.AVAILABLE]);
  });

  it('AVAILABLE → IN_PROGRESS, COMPLETED, or back to LOCKED', () => {
    const next = LEGAL_PHASE_TRANSITIONS.get(PhaseStatus.AVAILABLE);
    expect(next).toContain(PhaseStatus.IN_PROGRESS);
    expect(next).toContain(PhaseStatus.COMPLETED);
    expect(next).toContain(PhaseStatus.LOCKED);
    expect(next).toHaveLength(3);
  });

  it('IN_PROGRESS → COMPLETED or back to AVAILABLE', () => {
    const next = LEGAL_PHASE_TRANSITIONS.get(PhaseStatus.IN_PROGRESS);
    expect(next).toContain(PhaseStatus.COMPLETED);
    expect(next).toContain(PhaseStatus.AVAILABLE);
    expect(next).toHaveLength(2);
  });

  it('COMPLETED → INVALIDATED or back to AVAILABLE', () => {
    const next = LEGAL_PHASE_TRANSITIONS.get(PhaseStatus.COMPLETED);
    expect(next).toContain(PhaseStatus.INVALIDATED);
    expect(next).toContain(PhaseStatus.AVAILABLE);
    expect(next).toHaveLength(2);
  });

  it('INVALIDATED → AVAILABLE', () => {
    const next = LEGAL_PHASE_TRANSITIONS.get(PhaseStatus.INVALIDATED);
    expect(next).toEqual([PhaseStatus.AVAILABLE]);
  });

  it('ComponentStatus mirrors PhaseStatus exactly', () => {
    expect(LEGAL_COMPONENT_TRANSITIONS.size).toBe(LEGAL_PHASE_TRANSITIONS.size);
    for (const [key, val] of LEGAL_PHASE_TRANSITIONS) {
      const compKey = key as unknown as ComponentStatus;
      const compVal = LEGAL_COMPONENT_TRANSITIONS.get(compKey);
      expect(compVal).toBeDefined();
      expect(compVal).toEqual(val);
    }
  });
});

// ============================================================
// 3. Waiting Transition Table
// ============================================================

describe('LEGAL_WAITING_TRANSITIONS', () => {
  it('has exactly 4 source states', () => {
    expect(LEGAL_WAITING_TRANSITIONS.size).toBe(4);
  });

  it('WAITING_FOR_PRICE → PRICE_APPROACHING', () => {
    expect(LEGAL_WAITING_TRANSITIONS.get(WaitingStatus.WAITING_FOR_PRICE))
      .toEqual([WaitingStatus.PRICE_APPROACHING]);
  });

  it('PRICE_APPROACHING → AT_KPOI or back to WAITING_FOR_PRICE', () => {
    const next = LEGAL_WAITING_TRANSITIONS.get(WaitingStatus.PRICE_APPROACHING);
    expect(next).toContain(WaitingStatus.AT_KPOI);
    expect(next).toContain(WaitingStatus.WAITING_FOR_PRICE);
    expect(next).toHaveLength(2);
  });

  it('AT_KPOI → REACTION_STARTED, WAITING_FOR_PRICE, or PRICE_APPROACHING', () => {
    const next = LEGAL_WAITING_TRANSITIONS.get(WaitingStatus.AT_KPOI);
    expect(next).toContain(WaitingStatus.REACTION_STARTED);
    expect(next).toContain(WaitingStatus.WAITING_FOR_PRICE);
    expect(next).toContain(WaitingStatus.PRICE_APPROACHING);
    expect(next).toHaveLength(3);
  });

  it('REACTION_STARTED → back to WAITING_FOR_PRICE (round-trip)', () => {
    expect(LEGAL_WAITING_TRANSITIONS.get(WaitingStatus.REACTION_STARTED))
      .toEqual([WaitingStatus.WAITING_FOR_PRICE]);
  });
});

// ============================================================
// 4. Entry Sequence Transition Table
// ============================================================

describe('LEGAL_ENTRY_TRANSITIONS', () => {
  it('AWAITING_BREAK → BREAK_CONFIRMED only (SKIPPED removed per audit B6)', () => {
    const next = LEGAL_ENTRY_TRANSITIONS.get(EntrySequenceStatus.AWAITING_BREAK);
    expect(next).toContain(EntrySequenceStatus.BREAK_CONFIRMED);
    expect(next).toHaveLength(1);
  });

  it('BREAK_CONFIRMED → AWAITING_RETEST or AWAITING_BREAK (regress)', () => {
    const next = LEGAL_ENTRY_TRANSITIONS.get(EntrySequenceStatus.BREAK_CONFIRMED);
    expect(next).toContain(EntrySequenceStatus.AWAITING_RETEST);
    expect(next).toContain(EntrySequenceStatus.AWAITING_BREAK);
    expect(next).toHaveLength(2);
  });

  it('ENTRY_READY → ENTERED or back to REJECTION_CONFIRMED', () => {
    const next = LEGAL_ENTRY_TRANSITIONS.get(EntrySequenceStatus.ENTRY_READY);
    expect(next).toContain(EntrySequenceStatus.ENTERED);
    expect(next).toContain(EntrySequenceStatus.REJECTION_CONFIRMED);
    expect(next).toHaveLength(2);
  });

  it('ENTERED is terminal — empty allowed next', () => {
    expect(LEGAL_ENTRY_TRANSITIONS.get(EntrySequenceStatus.ENTERED)).toEqual([]);
  });

  it('ENTERED is only reachable from ENTRY_READY', () => {
    for (const [source, next] of LEGAL_ENTRY_TRANSITIONS) {
      if (next.includes(EntrySequenceStatus.ENTERED)) {
        expect(source).toBe(EntrySequenceStatus.ENTRY_READY);
      }
    }
  });

  it('no source state references SKIPPED (removed per audit B6)', () => {
    for (const [, next] of LEGAL_ENTRY_TRANSITIONS) {
      expect(next).not.toContain(EntrySequenceStatus.SKIPPED);
    }
  });
});

// ============================================================
// 5. Cross-Phase Transition Map
// ============================================================

describe('LEGAL_PHASE_TO_PHASE_TRANSITIONS', () => {
  it('covers all 5 phases', () => {
    expect(LEGAL_PHASE_TO_PHASE_TRANSITIONS.size).toBe(5);
  });

  it('PLANNING → WAITING', () => {
    expect(LEGAL_PHASE_TO_PHASE_TRANSITIONS.get(SessionPhase.PLANNING))
      .toContain(SessionPhase.WAITING);
  });

  it('WAITING → EXECUTION or back to PLANNING', () => {
    const next = LEGAL_PHASE_TO_PHASE_TRANSITIONS.get(SessionPhase.WAITING);
    expect(next).toContain(SessionPhase.EXECUTION);
    expect(next).toContain(SessionPhase.PLANNING);
    expect(next).toHaveLength(2);
  });

  it('EXECUTION → MANAGEMENT, REVIEW (skip), or WAITING (round-trip)', () => {
    const next = LEGAL_PHASE_TO_PHASE_TRANSITIONS.get(SessionPhase.EXECUTION);
    expect(next).toContain(SessionPhase.MANAGEMENT);
    expect(next).toContain(SessionPhase.REVIEW);
    expect(next).toContain(SessionPhase.WAITING);
    expect(next).toHaveLength(3);
  });

  it('MANAGEMENT → REVIEW', () => {
    expect(LEGAL_PHASE_TO_PHASE_TRANSITIONS.get(SessionPhase.MANAGEMENT))
      .toContain(SessionPhase.REVIEW);
  });

  it('REVIEW is terminal (maps to null)', () => {
    const next = LEGAL_PHASE_TO_PHASE_TRANSITIONS.get(SessionPhase.REVIEW);
    expect(next).toContain(null);
    expect(next).toHaveLength(1);
  });
});

// ============================================================
// 6. Event-to-Transition Mapping
// ============================================================

describe('EVENT_SESSION_TRANSITIONS', () => {
  it('PLANNING_COMPLETE maps IN_PLANNING → WAITING', () => {
    const transitions = EVENT_SESSION_TRANSITIONS.PLANNING_COMPLETE;
    expect(transitions).toHaveLength(1);
    expect(transitions[0]).toEqual({
      from: SessionStatus.IN_PLANNING,
      to: SessionStatus.WAITING,
    });
  });

  it('PRICE_ARRIVED maps WAITING → EXECUTING', () => {
    const transitions = EVENT_SESSION_TRANSITIONS.PRICE_ARRIVED;
    expect(transitions).toHaveLength(1);
    expect(transitions[0]).toEqual({
      from: SessionStatus.WAITING,
      to: SessionStatus.EXECUTING,
    });
  });

  it('TRADE_ENTERED maps EXECUTING → IN_TRADE', () => {
    expect(EVENT_SESSION_TRANSITIONS.TRADE_ENTERED).toEqual([
      { from: SessionStatus.EXECUTING, to: SessionStatus.IN_TRADE },
    ]);
  });

  it('TRADE_SKIPPED maps EXECUTING → REVIEWING (per audit M3)', () => {
    expect(EVENT_SESSION_TRANSITIONS.TRADE_SKIPPED).toEqual([
      { from: SessionStatus.EXECUTING, to: SessionStatus.REVIEWING },
    ]);
  });

  it('TRADE_EXITED maps IN_TRADE → REVIEWING (per audit M3)', () => {
    expect(EVENT_SESSION_TRANSITIONS.TRADE_EXITED).toEqual([
      { from: SessionStatus.IN_TRADE, to: SessionStatus.REVIEWING },
    ]);
  });

  it('SESSION_REVIEWED maps REVIEWING → COMPLETED only', () => {
    const transitions = EVENT_SESSION_TRANSITIONS.SESSION_REVIEWED;
    expect(transitions).toHaveLength(1);
    expect(transitions[0]).toEqual({
      from: SessionStatus.REVIEWING, to: SessionStatus.COMPLETED,
    });
  });

  it('SESSION_INVALIDATED maps WAITING → IN_PLANNING', () => {
    expect(EVENT_SESSION_TRANSITIONS.SESSION_INVALIDATED).toEqual([
      { from: SessionStatus.WAITING, to: SessionStatus.IN_PLANNING },
    ]);
  });

  it('all events are known transitions in the session table', () => {
    for (const [event, transitions] of Object.entries(EVENT_SESSION_TRANSITIONS)) {
      for (const { from, to } of transitions) {
        const allowed = LEGAL_SESSION_TRANSITIONS.get(from as SessionStatus);
        expect(allowed).toBeDefined();
        expect(allowed).toContain(to as SessionStatus);
      }
    }
  });
});

// ============================================================
// 7. Phase Component Order
// ============================================================

describe('PHASE_COMPONENT_ORDER', () => {
  it('PLANNING has 5 components in order', () => {
    const components = PHASE_COMPONENT_ORDER.get(SessionPhase.PLANNING);
    expect(components).toBeDefined();
    expect(components).toHaveLength(5);
    expect(components![0]).toBe(RealityComponentId.INSTRUMENT_SELECTION);
    expect(components![1]).toBe(RealityComponentId.MONTHLY_ANALYSIS);
    expect(components![2]).toBe(RealityComponentId.WEEKLY_ANALYSIS);
    expect(components![3]).toBe(RealityComponentId.DAILY_ANALYSIS);
    expect(components![4]).toBe(RealityComponentId.KPOI_IDENTIFICATION);
  });

  it('EXECUTION has 5 components in order', () => {
    const components = PHASE_COMPONENT_ORDER.get(SessionPhase.EXECUTION);
    expect(components).toBeDefined();
    expect(components).toHaveLength(5);
    expect(components![0]).toBe(RealityComponentId.POI_CONTACT);
    expect(components![4]).toBe(RealityComponentId.ENTRY_SEQUENCE);
  });

  it('MANAGEMENT has 2 components', () => {
    const components = PHASE_COMPONENT_ORDER.get(SessionPhase.MANAGEMENT);
    expect(components).toBeDefined();
    expect(components).toHaveLength(2);
    expect(components![0]).toBe(RealityComponentId.TRADE_MANAGEMENT_DECISION);
    expect(components![1]).toBe(RealityComponentId.EXIT_RECORD);
  });

  it('REVIEW has 1 component', () => {
    const components = PHASE_COMPONENT_ORDER.get(SessionPhase.REVIEW);
    expect(components).toBeDefined();
    expect(components).toHaveLength(1);
    expect(components![0]).toBe(RealityComponentId.SESSION_REVIEW);
  });

  it('WAITING has no components (it is a monitoring state, not a component phase)', () => {
    const components = PHASE_COMPONENT_ORDER.get(SessionPhase.WAITING);
    expect(components).toBeUndefined();
  });

  it('13 component IDs appear exactly once (WAITING_STATE is not in any phase order)', () => {
    const seen = new Set<string>();
    for (const [, components] of PHASE_COMPONENT_ORDER) {
      for (const c of components) {
        expect(seen.has(c)).toBe(false);
        seen.add(c);
      }
    }
    expect(seen.size).toBe(13);
    expect(seen.has(RealityComponentId.WAITING_STATE)).toBe(false);
  });
});

// ============================================================
// 8. Validation Rule → Component Mapping
// ============================================================

describe('VALIDATION_RULE_COMPONENT', () => {
  it('maps all rule IDs to a valid RealityComponentId', () => {
    const componentValues = Object.values(RealityComponentId);
    for (const [ruleId, compId] of Object.entries(VALIDATION_RULE_COMPONENT)) {
      expect(ruleId).toMatch(/^V-[A-Z]+-\d+$/);
      expect(componentValues).toContain(compId);
    }
  });

  it('contains exactly 36 validation rules', () => {
    expect(Object.keys(VALIDATION_RULE_COMPONENT)).toHaveLength(36);
  });

  it('all V-ENTRY rules map to ENTRY_SEQUENCE', () => {
    for (const [ruleId, compId] of Object.entries(VALIDATION_RULE_COMPONENT)) {
      if (ruleId.startsWith('V-ENTRY-')) {
        expect(compId).toBe(RealityComponentId.ENTRY_SEQUENCE);
      }
    }
  });

  it('all V-WAIT rules map to WAITING_STATE', () => {
    for (const [ruleId, compId] of Object.entries(VALIDATION_RULE_COMPONENT)) {
      if (ruleId.startsWith('V-WAIT-')) {
        expect(compId).toBe(RealityComponentId.WAITING_STATE);
      }
    }
  });
});

// ============================================================
// 9. Phase → Session Status Mapping
// ============================================================

describe('PHASE_TO_SESSION_STATUS', () => {
  it('maps PLANNING → IN_PLANNING', () => {
    expect(PHASE_TO_SESSION_STATUS[SessionPhase.PLANNING]).toBe(SessionStatus.IN_PLANNING);
  });

  it('maps WAITING → WAITING', () => {
    expect(PHASE_TO_SESSION_STATUS[SessionPhase.WAITING]).toBe(SessionStatus.WAITING);
  });

  it('maps EXECUTION → EXECUTING', () => {
    expect(PHASE_TO_SESSION_STATUS[SessionPhase.EXECUTION]).toBe(SessionStatus.EXECUTING);
  });

  it('maps MANAGEMENT → IN_TRADE', () => {
    expect(PHASE_TO_SESSION_STATUS[SessionPhase.MANAGEMENT]).toBe(SessionStatus.IN_TRADE);
  });

  it('maps REVIEW → REVIEWING (per audit M3)', () => {
    expect(PHASE_TO_SESSION_STATUS[SessionPhase.REVIEW]).toBe(SessionStatus.REVIEWING);
  });

  it('covers all 5 phases', () => {
    expect(Object.keys(PHASE_TO_SESSION_STATUS)).toHaveLength(5);
  });
});
