// ============================================================
// test: state-machine.snapshot.test.ts
//
// WR-1.1 Track 1.3: State machine baseline snapshot test.
//
// Verifies phase count, transition counts, no orphan states.
//
// Fail build on drift from certified baseline.
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  SessionStatus,
  SessionPhase,
  PhaseStatus,
  ComponentStatus,
  WaitingStatus,
  EntrySequenceStatus,
} from '../reality-types';

import {
  LEGAL_SESSION_TRANSITIONS,
  LEGAL_PHASE_TRANSITIONS,
  LEGAL_COMPONENT_TRANSITIONS,
  LEGAL_WAITING_TRANSITIONS,
  LEGAL_ENTRY_TRANSITIONS,
  LEGAL_PHASE_TO_PHASE_TRANSITIONS,
  PHASE_COMPONENT_ORDER,
} from '../reality-state-machine';

describe('State Machine Snapshot', () => {
  it('has 4 phases with ordered components (WAITING excluded)', () => {
    expect(PHASE_COMPONENT_ORDER.size).toBe(4);
  });

  it('has correct transition table entry counts', () => {
    expect(LEGAL_SESSION_TRANSITIONS.size).toBe(5);
    expect(LEGAL_PHASE_TRANSITIONS.size).toBe(5);
    expect(LEGAL_COMPONENT_TRANSITIONS.size).toBe(5);
    expect(LEGAL_WAITING_TRANSITIONS.size).toBe(4);
    expect(LEGAL_ENTRY_TRANSITIONS.size).toBe(8);
    expect(LEGAL_PHASE_TO_PHASE_TRANSITIONS.size).toBe(5);
  });

  it('has no orphan SessionStatus states', () => {
    const reachable = new Set<string>();
    for (const [from, tos] of LEGAL_SESSION_TRANSITIONS) {
      reachable.add(from);
      for (const to of tos) reachable.add(to);
    }
    for (const key of Object.keys(SessionStatus)) {
      expect(reachable.has(key)).toBe(true);
    }
  });

  it('has no orphan PhaseStatus states', () => {
    const reachable = new Set<string>();
    for (const [from, tos] of LEGAL_PHASE_TRANSITIONS) {
      reachable.add(from);
      for (const to of tos) reachable.add(to);
    }
    for (const key of Object.keys(PhaseStatus)) {
      expect(reachable.has(key)).toBe(true);
    }
  });

  it('has no orphan ComponentStatus states', () => {
    const reachable = new Set<string>();
    for (const [from, tos] of LEGAL_COMPONENT_TRANSITIONS) {
      reachable.add(from);
      for (const to of tos) reachable.add(to);
    }
    for (const key of Object.keys(ComponentStatus)) {
      expect(reachable.has(key)).toBe(true);
    }
  });

  it('has no orphan WaitingStatus states', () => {
    const reachable = new Set<string>();
    for (const [from, tos] of LEGAL_WAITING_TRANSITIONS) {
      reachable.add(from);
      for (const to of tos) reachable.add(to);
    }
    for (const key of Object.keys(WaitingStatus)) {
      expect(reachable.has(key)).toBe(true);
    }
  });

  it('has no orphan EntrySequenceStatus states', () => {
    const reachable = new Set<string>();
    for (const [from, tos] of LEGAL_ENTRY_TRANSITIONS) {
      reachable.add(from);
      for (const to of tos) reachable.add(to);
    }
    for (const key of Object.keys(EntrySequenceStatus)) {
      expect(reachable.has(key)).toBe(true);
    }
  });

  it('has no orphan SessionPhase states', () => {
    const reachable = new Set<string>();
    for (const [from, tos] of LEGAL_PHASE_TO_PHASE_TRANSITIONS) {
      reachable.add(from);
      for (const to of tos) {
        if (to !== null) reachable.add(to);
      }
    }
    for (const key of Object.keys(SessionPhase)) {
      expect(reachable.has(key)).toBe(true);
    }
  });

  it('PHASE_COMPONENT_ORDER covers expected phases', () => {
    const keys = new Set(PHASE_COMPONENT_ORDER.keys());
    expect(keys.has('PLANNING' as never)).toBe(true);
    expect(keys.has('EXECUTION' as never)).toBe(true);
    expect(keys.has('MANAGEMENT' as never)).toBe(true);
    expect(keys.has('REVIEW' as never)).toBe(true);
    // WAITING has no components — not in PHASE_COMPONENT_ORDER
  });
});
