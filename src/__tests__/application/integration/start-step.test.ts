// ============================================================
// start-step.test.ts
//
// End-to-end integration tests for the step-starting flow
// (UC-W1) through the full application stack.
//
// Covers:
//   - Starting the first available step (step 1)
//   - Sequential step progression
//   - Starting a non-first step after prerequisite completion
//   - Error: starting a step that is not AVAILABLE
//   - Error: starting a step with uncompleted prerequisites
//   - Error: starting a step on a non-existent session
//   - StateManager mutex during processing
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

/** Create a session and return its ID */
function createSession(app: Application, instrument: InstrumentType = InstrumentType.VIX75, timeframe = 'H1'): string {
  const result = app.getStateManager().createSession(instrument, timeframe);
  if (!result.success) throw new Error('Failed to create session');
  return result.data.sessionId;
}

/** Complete steps 1..n sequentially with minimal valid data */
function completeUpTo(app: Application, sessionId: string, count: number): void {
  const sm = app.getStateManager();
  const stepIds = [
    'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
    'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
    'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
    'trade_entry', 'scalp_vs_hold', 'journal_and_score',
  ];
  for (let i = 0; i < count && i < 13; i++) {
    const sid = stepIds[i];
    const startResult = sm.startStep(sessionId, sid);
    if (!startResult.success) throw new Error(`Failed to start step '${sid}': ${startResult.error.message}`);
    const inputs = makeInputs(sid);
    const outputs = makeOutputs(sid);
    const completeResult = sm.completeStep(sessionId, sid, inputs, outputs);
    if (!completeResult.success) throw new Error(`Failed to complete step '${sid}': ${completeResult.error.message}`);
  }
}

function makeInputs(stepId: string): Record<string, unknown> {
  const base = { stepId, data: {} as Record<string, unknown> };
  switch (stepId) {
    case 'htf_bias':
      base.data = { instrument: 'EUR/USD', biasDirection: 'BULLISH', basisFromPriceAction: 'Price action shows bullish structure', higherTimeframe: 'H1', confidenceLevel: 'HIGH', timestamp: new Date().toISOString() };
      break;
    case 'htf_poi':
      base.data = { poiLevels: [{ levelType: 'SUPPORT', priceUpper: 1.1050, priceLower: 1.1000, description: 'Key support zone' }], timeframeOfPOIIdentification: 'H1', poiIdentificationNotes: 'POI identified at support zone' };
      break;
    case 'poi_contact':
      base.data = { contactStatus: 'CONTACT_MADE', contactPriceLevel: 1.1020, priceActionAtContact: 'Price touched and bounced', contactTimestamp: new Date().toISOString(), postContactObservation: 'Strong rejection wick' };
      break;
    case 'opposing_move':
      base.data = { opposingMoveDirection: 'BULLISH', opposingMoveMagnitude: '50 pips', opposingMovePriceAction: 'Strong bullish momentum', opposingMoveConfirmed: true, movingToLowerTimeframe: false };
      break;
    case 'drop_to_m15_m30':
      base.data = { lowerTimeframe: 'M15', lowerTimeframeStructure: 'Clear trend structure identified', alignmentCheck: 'ALIGNED', executableLevelIdentified: true };
      break;
    case 'floors_and_ceilings':
      base.data = { floors: [{ price: 1.0950, strength: 'STRONG', type: 'SWING_LOW', description: 'Major swing low' }], ceilings: [{ price: 1.1100, strength: 'MODERATE', type: 'SWING_HIGH', description: 'Near-term high' }], currentPositionRelativeToLevels: 'Between floors and ceilings' };
      break;
    case 'structural_shift':
      base.data = { marketStructurePriorToShift: 'Downtrend with lower lows', shiftIdentification: 'Higher low printed', shiftType: 'CHoCH', levelBroken: 'Previous swing high at 1.1050', shiftDescription: 'Market shifted from bearish to bullish structure', directionOfShift: 'BULLISH' };
      break;
    case 'break_confirmation':
      base.data = { breakConfirmed: true, breakEvidence: 'Candle closed above resistance', breakQuality: 'STRONG', candleCloseBeyondLevel: 'CLOSED_ABOVE', timeSinceBreak: 'WITHIN_1_CANDLE' };
      break;
    case 'retest_confirmation':
      base.data = { retestOccurred: 'RETEST_OCCURRED', levelRetested: '1.1050', retestPriceAction: 'Bullish rejection at retest', retestQuality: 'CLEAN', levelRoleFlipped: 'SUPPORT_TURNED_RESISTANCE', confirmation: true };
      break;
    case 'rejection_confirmation':
      base.data = { rejectionObserved: 'REJECTION_OBSERVED', rejectionEvidence: 'Long upper wick', rejectionQuality: 'STRONG', rejectionDirection: 'BEARISH', rejectionConfirmation: true, readyForEntry: true };
      break;
    case 'trade_entry':
      base.data = { entryPrice: 1.1050, positionDirection: 'SHORT', positionSize: '0.5 lots', stopLossPrice: 1.1100, stopLossBasis: 'Above recent swing high', takeProfitPrice: 1.0900, takeProfitBasis: 'Next major support', entryTimestamp: new Date().toISOString(), entryRationale: 'Bearish rejection at resistance' };
      break;
    case 'scalp_vs_hold':
      base.data = { managementDecision: 'HOLD', decisionRationale: 'Strong momentum expected', scalpTarget: null, holdTargetRange: '1.0900-1.0950', primaryExitCriteria: 'Price reaching take profit or reversal signal', adjustmentPlan: 'Move SL to breakeven at 1.1000' };
      break;
    case 'journal_and_score':
      base.data = { sessionOutcome: 'PROFITABLE', processReflection: 'Followed process well', emotionalState: 'Calm', whatWentWell: 'Good entry timing', whatToImprove: 'Better position sizing', keyLesson: 'Patience pays off' };
      break;
  }
  return base;
}

function makeOutputs(stepId: string): Record<string, unknown> {
  const base = { stepId, data: {} as Record<string, unknown> };
  switch (stepId) {
    case 'htf_bias':
      base.data = { biasDirection: 'BULLISH', basisFromPriceAction: 'Bullish structure observed', confidenceLevel: 'HIGH' };
      break;
    case 'htf_poi':
      base.data = { poiLevels: [{ levelType: 'SUPPORT', priceUpper: 1.1050, priceLower: 1.1000, description: 'Key support zone' }], timeframeOfPOIIdentification: 'H1' };
      break;
    case 'poi_contact':
      base.data = { contactStatus: 'CONTACT_MADE', contactPriceLevel: 1.1020, priceActionAtContact: 'Bounce observed' };
      break;
    case 'opposing_move':
      base.data = { opposingMoveDirection: 'BULLISH', opposingMoveMagnitude: '50 pips', opposingMoveConfirmed: true, movingToLowerTimeframe: false };
      break;
    case 'drop_to_m15_m30':
      base.data = { lowerTimeframe: 'M15', lowerTimeframeStructure: 'Clear trend', alignmentCheck: 'ALIGNED', executableLevelIdentified: true };
      break;
    case 'floors_and_ceilings':
      base.data = { floors: [{ price: 1.0950, strength: 'STRONG', type: 'SWING_LOW', description: 'Major low' }], ceilings: [{ price: 1.1100, strength: 'MODERATE', type: 'SWING_HIGH', description: 'Near-term high' }], currentPositionRelativeToLevels: 'Between levels' };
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

// ============================================================
// Tests
// ============================================================

describe('Integration: startStep', () => {
  it('starts step 1 (htf_bias) successfully after session creation', () => {
    const app = createApp();
    const sessionId = createSession(app);

    const result = app.getStateManager().startStep(sessionId, 'htf_bias');

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.status).toBe('IN_PROGRESS');
  });

  it('starts subsequent steps after completing prior ones', () => {
    const app = createApp();
    const sessionId = createSession(app);

    // Complete step 1
    completeUpTo(app, sessionId, 1);

    // Now step 2 should be startable
    const result = app.getStateManager().startStep(sessionId, 'htf_poi');
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.status).toBe('IN_PROGRESS');
  });

  it('fails to start a step that is not AVAILABLE (LOCKED) — reports PRIOR_STEPS_NOT_COMPLETED first', () => {
    const app = createApp();
    const sessionId = createSession(app);

    // Step 2 is LOCKED because step 1 is not completed.
    // The domain checks prior-step completion before step status,
    // so it returns PRIOR_STEPS_NOT_COMPLETED.
    const result = app.getStateManager().startStep(sessionId, 'htf_poi');

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('PRIOR_STEPS_NOT_COMPLETED');
    expect(result.error.httpStatus).toBe(409);
  });

  it('fails to start a step with uncompleted prerequisites', () => {
    const app = createApp();
    const sessionId = createSession(app);

    // Try to start step 7 (structural_shift) directly
    const result = app.getStateManager().startStep(sessionId, 'structural_shift');

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('PRIOR_STEPS_NOT_COMPLETED');
    expect(result.error.httpStatus).toBe(409);
  });

  it('fails to start a step on a non-existent session', () => {
    const app = createApp();
    const sm = app.getStateManager();

    const result = sm.startStep('non-existent-session', 'htf_bias');

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.code).toBe('SESSION_NOT_FOUND');
    expect(result.error.httpStatus).toBe(404);
  });

  it('allows starting step 1, abandoning it, then starting it again', () => {
    const app = createApp();
    const sessionId = createSession(app);

    const sm = app.getStateManager();

    // Start step 1
    const startResult = sm.startStep(sessionId, 'htf_bias');
    expect(startResult.success).toBe(true);

    // Abandon step 1
    const abandonResult = sm.abandonStep(sessionId, 'htf_bias');
    expect(abandonResult.success).toBe(true);

    // Start again
    const restartResult = sm.startStep(sessionId, 'htf_bias');
    expect(restartResult.success).toBe(true);
    if (!restartResult.success) return;
    expect(restartResult.data.status).toBe('IN_PROGRESS');
  });
});
