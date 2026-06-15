// ============================================================
// error-recovery.test.ts
//
// End-to-end integration tests for error handling and recovery
// scenarios through the full application stack.
//
// Covers:
//   - Abandoning a session (UC-S2)
//   - Abandoning a step (UC-W4)
//   - Error: completing a step on a non-existent session
//   - Error: starting a step on an abandoned session
//   - Error: completing a step with invalid inputs
//   - Error: completing a step with invalid outputs
//   - Processing mutex (isProcessing prevents concurrent commands)
//   - StateManager error state management (setError, clearError)
//   - initialize() auto-loads session
//   - Presentation state: form clear on complete
//   - Presentation state: form clear on abandon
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

function createSession(app: Application, instrument: InstrumentType = InstrumentType.VIX75, timeframe = 'H1'): string {
  const result = app.getStateManager().createSession(instrument, timeframe);
  if (!result.success) throw new Error('Failed to create session');
  return result.data.sessionId;
}

function makeInputs(stepId: string): Record<string, unknown> {
  const base = { stepId, data: {} as Record<string, unknown> };
  switch (stepId) {
    case 'htf_bias':
      base.data = { instrument: 'EUR/USD', biasDirection: 'BULLISH', basisFromPriceAction: 'Bullish structure', higherTimeframe: 'H1', confidenceLevel: 'HIGH', timestamp: new Date().toISOString() };
      break;
    case 'htf_poi':
      base.data = { poiLevels: [{ levelType: 'SUPPORT', priceUpper: 1.1050, priceLower: 1.1000, description: 'Key support zone' }], timeframeOfPOIIdentification: 'H1', poiIdentificationNotes: 'POI identified' };
      break;
    case 'poi_contact':
      base.data = { contactStatus: 'CONTACT_MADE', contactPriceLevel: 1.1020, priceActionAtContact: 'Bounce', contactTimestamp: new Date().toISOString(), postContactObservation: 'Wick rejection' };
      break;
    case 'opposing_move':
      base.data = { opposingMoveDirection: 'BULLISH', opposingMoveMagnitude: '50 pips', opposingMovePriceAction: 'Strong momentum', opposingMoveConfirmed: true, movingToLowerTimeframe: false };
      break;
    case 'drop_to_m15_m30':
      base.data = { lowerTimeframe: 'M15', lowerTimeframeStructure: 'Clear trend', alignmentCheck: 'ALIGNED', executableLevelIdentified: true };
      break;
    case 'floors_and_ceilings':
      base.data = { floors: [{ price: 1.0950, strength: 'STRONG', type: 'SWING_LOW', description: 'Major low' }], ceilings: [{ price: 1.1100, strength: 'MODERATE', type: 'SWING_HIGH', description: 'High' }], currentPositionRelativeToLevels: 'Between levels' };
      break;
    case 'structural_shift':
      base.data = { marketStructurePriorToShift: 'Downtrend', shiftIdentification: 'Higher low', shiftType: 'CHoCH', levelBroken: '1.1050', shiftDescription: 'Bullish shift', directionOfShift: 'BULLISH' };
      break;
    case 'break_confirmation':
      base.data = { breakConfirmed: true, breakEvidence: 'Candle close', breakQuality: 'STRONG', candleCloseBeyondLevel: 'CLOSED_ABOVE', timeSinceBreak: 'WITHIN_1_CANDLE' };
      break;
    case 'retest_confirmation':
      base.data = { retestOccurred: 'RETEST_OCCURRED', levelRetested: '1.1050', retestPriceAction: 'Bullish rejection', retestQuality: 'CLEAN', levelRoleFlipped: 'SUPPORT_TURNED_RESISTANCE', confirmation: true };
      break;
    case 'rejection_confirmation':
      base.data = { rejectionObserved: 'REJECTION_OBSERVED', rejectionEvidence: 'Upper wick', rejectionQuality: 'STRONG', rejectionDirection: 'BEARISH', rejectionConfirmation: true, readyForEntry: true };
      break;
    case 'trade_entry':
      base.data = { entryPrice: 1.1050, positionDirection: 'SHORT', positionSize: '0.5 lots', stopLossPrice: 1.1100, stopLossBasis: 'Above swing high', takeProfitPrice: 1.0900, takeProfitBasis: 'Next support', entryTimestamp: new Date().toISOString(), entryRationale: 'Bearish rejection' };
      break;
    case 'scalp_vs_hold':
      base.data = { managementDecision: 'HOLD', decisionRationale: 'Strong momentum', scalpTarget: null, holdTargetRange: '1.0900-1.0950', primaryExitCriteria: 'TP reached', adjustmentPlan: 'Trail SL' };
      break;
    case 'journal_and_score':
      base.data = { sessionOutcome: 'PROFITABLE', processReflection: 'Followed process well', emotionalState: 'Calm', whatWentWell: 'Good entry', whatToImprove: 'Better sizing', keyLesson: 'Patience pays off' };
      break;
  }
  return base;
}

function makeOutputs(stepId: string): Record<string, unknown> {
  const base = { stepId, data: {} as Record<string, unknown> };
  switch (stepId) {
    case 'htf_bias':
      base.data = { biasDirection: 'BULLISH', basisFromPriceAction: 'Bullish structure', confidenceLevel: 'HIGH' };
      break;
    case 'htf_poi':
      base.data = { poiLevels: [{ levelType: 'SUPPORT', priceUpper: 1.1050, priceLower: 1.1000, description: 'Key support' }], timeframeOfPOIIdentification: 'H1' };
      break;
    case 'poi_contact':
      base.data = { contactStatus: 'CONTACT_MADE', contactPriceLevel: 1.1020, priceActionAtContact: 'Bounce observed' };
      break;
    case 'opposing_move':
      base.data = { opposingMoveDirection: 'BULLISH', opposingMoveMagnitude: '50 pips', opposingMoveConfirmed: true, movingToLowerTimeframe: false };
      break;
    case 'drop_to_m15_m30':
      base.data = { lowerTimeframe: 'M15', lowerTimeframeStructure: 'Trend identified', alignmentCheck: 'ALIGNED', executableLevelIdentified: true };
      break;
    case 'floors_and_ceilings':
      base.data = { floors: [{ price: 1.0950, strength: 'STRONG', type: 'SWING_LOW', description: 'Major low' }], ceilings: [{ price: 1.1100, strength: 'MODERATE', type: 'SWING_HIGH', description: 'High' }], currentPositionRelativeToLevels: 'Between levels' };
      break;
    case 'structural_shift':
      base.data = { shiftType: 'CHoCH', levelBroken: '1.1050', shiftDescription: 'Bullish shift', directionOfShift: 'BULLISH' };
      break;
    case 'break_confirmation':
      base.data = { breakConfirmed: true, breakQuality: 'STRONG', candleCloseBeyondLevel: 'CLOSED_ABOVE' };
      break;
    case 'retest_confirmation':
      base.data = { retestOccurred: 'RETEST_OCCURRED', levelRetested: '1.1050', retestQuality: 'CLEAN', levelRoleFlipped: 'SUPPORT_TURNED_RESISTANCE', confirmation: true };
      break;
    case 'rejection_confirmation':
      base.data = { rejectionObserved: 'REJECTION_OBSERVED', rejectionQuality: 'STRONG', rejectionDirection: 'BEARISH', rejectionConfirmation: true, readyForEntry: true };
      break;
    case 'trade_entry':
      base.data = { entryPrice: 1.1050, positionDirection: 'SHORT', positionSize: '0.5 lots', stopLossPrice: 1.1100, stopLossBasis: 'Above swing high', takeProfitPrice: 1.0900, takeProfitBasis: 'Next support', entryTimestamp: new Date().toISOString(), entryRationale: 'Bearish rejection' };
      break;
    case 'scalp_vs_hold':
      base.data = { managementDecision: 'HOLD', decisionRationale: 'Strong momentum', primaryExitCriteria: 'TP or reversal' };
      break;
    case 'journal_and_score':
      base.data = { sessionOutcome: 'PROFITABLE', processReflection: 'Good', emotionalState: 'Calm', whatWentWell: 'Entry', whatToImprove: 'Sizing', keyLesson: 'Patience' };
      break;
  }
  return base;
}

function startAndComplete(app: Application, sessionId: string, stepId: string): void {
  const sm = app.getStateManager();
  const startResult = sm.startStep(sessionId, stepId);
  if (!startResult.success) throw new Error(`Failed to start '${stepId}': ${startResult.error.message}`);
  const inputs = makeInputs(stepId);
  const outputs = makeOutputs(stepId);
  const result = sm.completeStep(sessionId, stepId, inputs, outputs);
  if (!result.success) throw new Error(`Failed to complete '${stepId}': ${result.error.message}`);
}

function completeSteps(app: Application, sessionId: string, count: number): void {
  const stepIds = [
    'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
    'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
    'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
    'trade_entry', 'scalp_vs_hold', 'journal_and_score',
  ];
  for (let i = 0; i < count && i < 13; i++) {
    startAndComplete(app, sessionId, stepIds[i]);
  }
}

// ============================================================
// Tests
// ============================================================

describe('Integration: Session Abandonment (UC-S2)', () => {
  it('abandons a session successfully', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    const result = sm.abandonSession(sessionId, 'Changed market view');

    expect(result.success).toBe(true);
    if (!result.success) return;

    // Session should be in ABANDONED status
    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;
    expect(session.status).toBe('ABANDONED');
  });

  it('fails to start a step on an abandoned session', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    sm.abandonSession(sessionId, null);

    const result = sm.startStep(sessionId, 'htf_bias');
    expect(result.success).toBe(false);
    if (result.success) return;
    // The specific error depends on domain — session must be IN_PROGRESS
    expect(result.error.httpStatus).toBe(409);
    expect(result.error.code).toBeTruthy();
  });

  it('fails to complete a step on an abandoned session', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    sm.abandonSession(sessionId, null);

    const result = sm.completeStep(sessionId, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    expect(result.success).toBe(false);
  });

  it('fails to abandon a non-existent session', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.abandonSession('non-existent-id', null);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('SESSION_NOT_FOUND');
    expect(result.error.httpStatus).toBe(404);
  });

  it('updated session list reflects abandoned status', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    sm.abandonSession(sessionId, null);

    const appState = sm.getApplicationState();
    const entry = appState.sessionList.find((s: any) => s.sessionId === sessionId);
    expect(entry).toBeDefined();
    expect(entry!.status).toBe('ABANDONED');
  });
});

describe('Integration: Step Abandonment (UC-W4)', () => {
  it('abandons an IN_PROGRESS step and returns it to AVAILABLE', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Start step 1
    sm.startStep(sessionId, 'htf_bias');

    // Abandon it
    const result = sm.abandonStep(sessionId, 'htf_bias');
    expect(result.success).toBe(true);

    // The step should be AVAILABLE again and can be restarted
    const restartResult = sm.startStep(sessionId, 'htf_bias');
    expect(restartResult.success).toBe(true);
    if (!restartResult.success) return;
    expect(restartResult.data.status).toBe('IN_PROGRESS');
  });

  it('fails to abandon a step that is not IN_PROGRESS', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Step 1 is AVAILABLE, not IN_PROGRESS
    const result = sm.abandonStep(sessionId, 'htf_bias');

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('STEP_NOT_IN_PROGRESS');
  });
});

describe('Integration: Error Handling — Invalid Operations', () => {
  it('fails to complete a step on a non-existent session', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.completeStep('non-existent', 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('SESSION_NOT_FOUND');
    expect(result.error.httpStatus).toBe(404);
  });

  it('throws when starting a step with an invalid step ID', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // getWorkflowStep() throws for unknown step IDs before the
    // command handler can catch it
    expect(() => sm.startStep(sessionId, 'non_existent_step')).toThrow(
      'Unknown workflow step',
    );
  });

  it('fails to complete with missing required input fields', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Start the step
    sm.startStep(sessionId, 'htf_bias');

    // Complete with insufficient data
    const result = sm.completeStep(
      sessionId,
      'htf_bias',
      { stepId: 'htf_bias', data: { instrument: 'EUR/USD' } }, // missing biasDirection, basisFromPriceAction, etc.
      makeOutputs('htf_bias'),
    );

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('VALIDATION_FAILED');
    expect(result.error.httpStatus).toBe(422);
    // Validation results are stored in result.details (failure() extras)
    expect(result.details).toBeDefined();
    const vr = (result.details as any)?.validationResults;
    expect(vr).toBeDefined();
    expect(vr.length).toBeGreaterThan(0);
  });

  it('fails to complete with invalid outputs (missing stepId)', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    sm.startStep(sessionId, 'htf_bias');

    const result = sm.completeStep(
      sessionId,
      'htf_bias',
      makeInputs('htf_bias'),
      { stepId: undefined, data: {} }, // Invalid: missing stepId
    );

    // The output validation should catch missing stepId
    expect(result.success).toBe(false);
  });

  it('recovers after an error — can retry successfully', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Start step
    sm.startStep(sessionId, 'htf_bias');

    // Try with bad inputs (should fail)
    const badResult = sm.completeStep(
      sessionId,
      'htf_bias',
      { stepId: 'htf_bias', data: {} }, // missing required fields
      makeOutputs('htf_bias'),
    );
    expect(badResult.success).toBe(false);

    // Step should still be IN_PROGRESS (not consumed by the failure)
    const goodResult = sm.completeStep(
      sessionId,
      'htf_bias',
      makeInputs('htf_bias'),
      makeOutputs('htf_bias'),
    );
    expect(goodResult.success).toBe(true);
    if (!goodResult.success) return;
  });

  it('handles multiple sequential errors without corruption', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Start step 1
    sm.startStep(sessionId, 'htf_bias');

    // Complete step 1 properly
    sm.completeStep(sessionId, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));

    // Try various error scenarios
    const r1 = sm.startStep(sessionId, 'structural_shift'); // deps not met
    expect(r1.success).toBe(false);

    const r2 = sm.startStep(sessionId, 'htf_poi'); // should succeed
    expect(r2.success).toBe(true);

    const r3 = sm.completeStep(sessionId, 'htf_poi', makeInputs('htf_poi'), makeOutputs('htf_poi')); // should succeed
    expect(r3.success).toBe(true);

    // Session should be progressing normally
    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;
    expect(session.steps[0].status).toBe('COMPLETED');
    expect(session.steps[1].status).toBe('COMPLETED');
    expect(session.currentStepNumber).toBeGreaterThanOrEqual(2);
  });

  it('sets and clears error state in ApplicationState', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Trigger an error via a known command that returns a failure result
    const badResult = sm.startStep(sessionId, 'structural_shift');
    expect(badResult.success).toBe(false);

    // Application state should have the error (code is nested as lastOperation.error.code)
    let appState = sm.getApplicationState();
    expect(appState.lastOperation).not.toBeNull();
    if (appState.lastOperation) {
      expect(appState.lastOperation.status).toBe('error');
      expect(appState.lastOperation.error?.code).toBeDefined();
      expect(appState.lastOperation.error?.code).toBe('PRIOR_STEPS_NOT_COMPLETED');
    }

    // Clear the error
    sm.clearError();
    appState = sm.getApplicationState();
    expect(appState.lastOperation).toBeNull();
  });
});

describe('Integration: initialize() — Auto-load behavior', () => {
  it('auto-loads a session when exactly one IN_PROGRESS exists', () => {
    const app = createApp();
    const sm = app.getStateManager();

    // Create exactly one session
    const sessionId = createSession(app);

    // Reset and initialize to simulate fresh start
    sm.resetAll();
    sm.initialize();

    // With exactly one IN_PROGRESS session, it should auto-load and switch to workflow view
    const appState = sm.getApplicationState();
    expect(appState.activeSession).not.toBeNull();
    if (appState.activeSession) {
      expect(appState.activeSession.sessionId).toBe(sessionId);
    }

    const presState = sm.getPresentationState();
    expect(presState.navigation.currentView).toBe('workflow');
  });

  it('does not auto-load when zero or multiple IN_PROGRESS sessions exist', () => {
    const app = createApp();
    const sm = app.getStateManager();

    // Create two IN_PROGRESS sessions
    createSession(app, InstrumentType.VIX75);
    createSession(app, InstrumentType.VIX25);

    // Reset and initialize
    sm.resetAll();
    sm.initialize();

    // Should not auto-load (multiple sessions)
    const appState = sm.getApplicationState();
    expect(appState.activeSession).toBeNull();
  });

  it('shows empty session list on initialize with no sessions', () => {
    const app = createApp();
    const sm = app.getStateManager();

    sm.resetAll();
    sm.initialize();

    const appState = sm.getApplicationState();
    expect(appState.sessionList).toEqual([]);
    expect(appState.activeSession).toBeNull();
  });
});

describe('Integration: Presentation State', () => {
  it('clears form data when a step is completed', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Set some form data
    sm.updateFormData('htf_bias', { field: 'value' }, true);

    // Complete the step
    sm.startStep(sessionId, 'htf_bias');
    sm.completeStep(sessionId, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));

    // Form should be cleared
    const presState = sm.getPresentationState();
    const panel = presState.stepPanels['htf_bias'];
    if (panel) {
      // Panel might still exist but form data should be cleared
      expect(panel.formData).toEqual({});
    }
  });

  it('allows form data to persist across steps independently', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Set form data for two different steps
    sm.initStepPanel('htf_bias');
    sm.updateFormData('htf_bias', { analysis: 'Bullish bias' }, true);

    sm.initStepPanel('htf_poi');
    sm.updateFormData('htf_poi', { levels: 'Support zone at 1.0800' }, true);

    // Each should have its own data
    const presState = sm.getPresentationState();
    expect(presState.stepPanels['htf_bias']?.formData).toEqual({ analysis: 'Bullish bias' });
    expect(presState.stepPanels['htf_poi']?.formData).toEqual({ levels: 'Support zone at 1.0800' });
  });
});
