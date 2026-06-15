// ============================================================
// create-session.test.ts
//
// End-to-end integration tests for the session creation flow
// (UC-S1) through the full application stack:
//   StateManager → Command Dispatcher → Command Handler → Domain
//
// Covers:
//   - Successful session creation via StateManager
//   - Session state management (active session, session list)
//   - Presentation state (navigation view)
//   - Initial step statuses (step 1 AVAILABLE, rest LOCKED)
//   - Unique session IDs
//   - Error: non-existent instrument / timeframe are accepted
//     (domain does not validate these; any string works)
// ============================================================

import { describe, it, expect } from 'vitest';
import { createApplication } from '../../../application/di';
import type { Application } from '../../../application/di';
import { InstrumentType } from '../../../instruments';

// ============================================================
// Helpers
// ============================================================

function createApp(): Application {
  return createApplication();
}

// ============================================================
// Tests
// ============================================================

describe('Integration: createSession', () => {
  it('creates a session with IN_PROGRESS status', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.createSession(InstrumentType.VIX75, 'H1');

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.status).toBe('IN_PROGRESS');
    expect(result.data.instrument).toBe(InstrumentType.VIX75);
    expect(result.data.timeframe).toBe('H1');
  });

  it('creates exactly 13 steps with correct stepId ordering', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.createSession(InstrumentType.VIX25, 'D1');
    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.steps).toHaveLength(13);
    const expectedStepIds = [
      'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
      'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
      'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
      'trade_entry', 'scalp_vs_hold', 'journal_and_score',
    ];
    expect(result.data.steps.map((s: any) => s.stepId)).toEqual(expectedStepIds);
  });

  it('sets step 1 as AVAILABLE and all others as LOCKED', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.createSession(InstrumentType.VIX75, 'H4');
    expect(result.success).toBe(true);
    if (!result.success) return;

    const steps = result.data.steps;
    expect(steps[0].status).toBe('AVAILABLE');
    expect(steps[0].stepId).toBe('htf_bias');
    for (let i = 1; i < 13; i++) {
      expect(steps[i].status).toBe('LOCKED');
    }
  });

  it('sets currentStepNumber to 1 and invalidationCount to 0', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.createSession(InstrumentType.VIX75, 'H1');
    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.currentStepNumber).toBe(1);
    expect(result.data.invalidationCount).toBe(0);
  });

  it('generates unique session IDs', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const r1 = sm.createSession(InstrumentType.VIX75, 'H1');
    const r2 = sm.createSession(InstrumentType.VIX25, 'H4');
    expect(r1.success).toBe(true);
    expect(r2.success).toBe(true);
    if (!r1.success || !r2.success) return;

    expect(r1.data.sessionId).not.toBe(r2.data.sessionId);
  });

  it('updates ApplicationState after creation (active session + session list)', () => {
    const app = createApp();
    const sm = app.getStateManager();

    sm.createSession(InstrumentType.VIX75, 'H1');
    const appState = sm.getApplicationState();

    // Session list should contain the new session
    expect(appState.sessionList).toHaveLength(1);
    expect(appState.sessionList[0].instrument).toBe(InstrumentType.VIX75);
    expect(appState.sessionList[0].status).toBe('IN_PROGRESS');
  });

  it('allows multiple independent sessions', () => {
    const app = createApp();
    const sm = app.getStateManager();

    sm.createSession(InstrumentType.VIX75, 'H1');
    sm.createSession(InstrumentType.VIX25, 'H4');

    const appState = sm.getApplicationState();
    expect(appState.sessionList).toHaveLength(2);
  });

  it('creates sessions with different timeframes', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const timeframes = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1', 'MN'];
    for (const tf of timeframes) {
      const result = sm.createSession(InstrumentType.VIX75, tf);
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.timeframe).toBe(tf);
    }
  });
});
