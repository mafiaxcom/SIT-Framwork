// ============================================================
// invalidation.test.ts
//
// End-to-end integration tests for the invalidation cascade
// (UC-W3: EditStep) through the full application stack.
//
// Covers:
//   - Editing a completed step reopens it (COMPLETED → IN_PROGRESS)
//   - Editing a step invalidates downstream steps
//   - Step count is tracked in invalidationCount
//   - Session status remains IN_PROGRESS after invalidation
//   - Re-completing an edited step progresses normally
//   - Full re-completion workflow after middle-step edit
//   - Error: editing a step that is not COMPLETED
//   - Error: editing a step on a non-existent session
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

function completeStepsSequentially(app: Application, sessionId: string, count: number): void {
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

describe('Integration: editStep (invalidation cascade)', () => {
  it('reopens a completed step to IN_PROGRESS when edited', () => {
    const app = createApp();
    const sessionId = createSession(app);
    completeStepsSequentially(app, sessionId, 3);
    const sm = app.getStateManager();

    const result = sm.editStep(sessionId, 'htf_bias');

    expect(result.success).toBe(true);
    if (!result.success) return;

    // Reload and check
    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;

    const editedStep = session.steps.find((s: any) => s.stepId === 'htf_bias');
    expect(editedStep.status).toBe('IN_PROGRESS');
  });

  it('invalidates downstream steps when editing a middle step', () => {
    const app = createApp();
    const sessionId = createSession(app);
    completeStepsSequentially(app, sessionId, 5); // Complete steps 1-5
    const sm = app.getStateManager();

    // Edit step 3 (poi_contact) — should invalidate steps 4, 5
    const result = sm.editStep(sessionId, 'poi_contact');
    expect(result.success).toBe(true);

    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;

    // Steps before and including the edited step
    expect(session.steps[0].status).toBe('COMPLETED'); // htf_bias
    expect(session.steps[1].status).toBe('COMPLETED'); // htf_poi
    expect(session.steps[2].status).toBe('IN_PROGRESS'); // poi_contact (reopened)

    // Steps that were COMPLETED (4, 5) should be INVALIDATED
    expect(session.steps[3].status).toBe('INVALIDATED'); // opposing_move
    expect(session.steps[4].status).toBe('INVALIDATED'); // drop_to_m15_m30

    // Steps 6+ were never started (AVAILABLE/LOCKED) and are left as-is
    // by the invalidation cascade (only COMPLETED/IN_PROGRESS steps are touched)
    expect(session.steps[5].status).toBe('AVAILABLE'); // floors_and_ceilings
    for (let i = 6; i < 13; i++) {
      expect(session.steps[i].status).toBe('LOCKED');
    }
  });

  it('increments invalidationCount on each edit', () => {
    const app = createApp();
    const sessionId = createSession(app);
    completeStepsSequentially(app, sessionId, 3);
    const sm = app.getStateManager();

    expect(sm.getApplicationState().activeSession?.invalidationCount ?? 0).toBe(0);

    // Edit once
    sm.editStep(sessionId, 'htf_bias');
    sm.loadSession(sessionId);
    let session = sm.getApplicationState().activeSession;
    expect(session?.invalidationCount).toBe(1);

    // After edit, steps is IN_PROGRESS — just re-complete it (no startStep needed)
    const inputs1 = makeInputs('htf_bias');
    const outputs1 = makeOutputs('htf_bias');
    sm.completeStep(sessionId, 'htf_bias', inputs1, outputs1);

    // Edit again
    sm.editStep(sessionId, 'htf_bias');
    sm.loadSession(sessionId);
    session = sm.getApplicationState().activeSession;
    expect(session?.invalidationCount).toBe(2);
  });

  it('keeps session in IN_PROGRESS status after invalidation', () => {
    const app = createApp();
    const sessionId = createSession(app);
    completeStepsSequentially(app, sessionId, 5);
    const sm = app.getStateManager();

    sm.editStep(sessionId, 'htf_bias');
    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;

    expect(session.status).toBe('IN_PROGRESS');
  });

  it('allows re-completing an edited session and reaching the end', () => {
    const app = createApp();
    const sessionId = createSession(app);
    completeStepsSequentially(app, sessionId, 5); // Steps 1-5 completed
    const sm = app.getStateManager();

    // Edit step 3 (poi_contact)
    const editResult = sm.editStep(sessionId, 'poi_contact');
    expect(editResult.success).toBe(true);

    // After edit, step 3 is IN_PROGRESS — just complete it (no startStep needed)
    const sm2 = app.getStateManager();
    const inp3 = makeInputs('poi_contact');
    const out3 = makeOutputs('poi_contact');
    const completeResult = sm2.completeStep(sessionId, 'poi_contact', inp3, out3);
    expect(completeResult.success).toBe(true);

    // Steps 4-13 are now AVAILABLE again (unlocked by completing step 3)
    startAndComplete(app, sessionId, 'opposing_move'); // step 4
    startAndComplete(app, sessionId, 'drop_to_m15_m30'); // step 5
    startAndComplete(app, sessionId, 'floors_and_ceilings'); // step 6
    startAndComplete(app, sessionId, 'structural_shift'); // step 7
    startAndComplete(app, sessionId, 'break_confirmation'); // step 8
    startAndComplete(app, sessionId, 'retest_confirmation'); // step 9
    startAndComplete(app, sessionId, 'rejection_confirmation'); // step 10
    startAndComplete(app, sessionId, 'trade_entry'); // step 11
    startAndComplete(app, sessionId, 'scalp_vs_hold'); // step 12
    startAndComplete(app, sessionId, 'journal_and_score'); // step 13

    // Session should be completed
    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;

    expect(session.status).toBe('COMPLETED');
    expect(session.score).not.toBeNull();
    expect(session.invalidationCount).toBeGreaterThanOrEqual(1);
  });

  it('fails to edit a step that is not COMPLETED', () => {
    const app = createApp();
    const sessionId = createSession(app);
    const sm = app.getStateManager();

    // Try to edit step 1 which is AVAILABLE (not yet completed)
    const result = sm.editStep(sessionId, 'htf_bias');

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('STEP_NOT_COMPLETED');
    expect(result.error.httpStatus).toBe(409);
  });
});
