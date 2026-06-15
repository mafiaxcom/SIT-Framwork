// ============================================================
// full-workflow-bullish.test.ts
//
// End-to-end integration test for a complete bullish workflow.
//
// A trader goes through all 13 steps of the SIT workflow with
// a bullish bias — from HTF bias identification through to
// journaling and scoring.
//
// Tests the full application stack:
//   StateManager → Command Dispatcher → Command Handler → Domain
//
// Covers:
//   - Complete 13-step cycle
//   - Session completion
//   - Score calculation
//   - State management throughout
//   - All step inputs validated end-to-end
// ============================================================

import { describe, it, expect } from 'vitest';
import { createApplication } from '../../../application/di';
import type { Application } from '../../../application/di';
import { InstrumentType } from '../../../instruments';

// ============================================================
// Step-specific test data builders — Bullish workflow
// ============================================================

function htfBiasData() {
  return {
    inputs: {
      stepId: 'htf_bias' as const,
      data: {
        instrument: 'EUR/USD',
        higherTimeframe: 'H1',
        biasDirection: 'BULLISH',
        basisFromPriceAction: 'Higher timeframe shows clear uptrend with higher highs and higher lows. Price is above all major EMAs.',
        confidenceLevel: 'HIGH',
        timestamp: new Date('2024-03-15T08:00:00Z'),
      },
    },
    outputs: {
      stepId: 'htf_bias' as const,
      data: {
        biasDirection: 'BULLISH',
        basisFromPriceAction: 'Higher timeframe shows clear uptrend with higher highs and higher lows. Price is above all major EMAs.',
        confidenceLevel: 'HIGH',
      },
    },
  };
}

function htfPoiData() {
  return {
    inputs: {
      stepId: 'htf_poi' as const,
      data: {
        poiLevels: [
          {
            levelType: 'SUPPORT',
            priceUpper: 1.0820,
            priceLower: 1.0800,
            description: 'Key demand zone — previous resistance turned support',
          },
          {
            levelType: 'LIQUIDITY_LEVEL',
            priceUpper: 1.0780,
            priceLower: 1.0770,
            description: 'Liquidity below recent swing low',
          },
        ],
        timeframeOfPOIIdentification: 'H1',
        poiIdentificationNotes: 'Identified key demand zone at 1.0800-1.0820 where price previously reversed. Liquidity sits below 1.0780.',
      },
    },
    outputs: {
      stepId: 'htf_poi' as const,
      data: {
        poiLevels: [
          {
            levelType: 'SUPPORT',
            priceUpper: 1.0820,
            priceLower: 1.0800,
            description: 'Key demand zone',
          },
          {
            levelType: 'LIQUIDITY_LEVEL',
            priceUpper: 1.0780,
            priceLower: 1.0770,
            description: 'Liquidity below swing low',
          },
        ],
        timeframeOfPOIIdentification: 'H1',
      },
    },
  };
}

function poiContactData() {
  return {
    inputs: {
      stepId: 'poi_contact' as const,
      data: {
        contactStatus: 'CONTACT_MADE',
        contactPriceLevel: 1.0810,
        priceActionAtContact: 'Price entered demand zone with a bullish engulfing candle. Strong buying pressure at the level.',
        contactTimestamp: new Date('2024-03-15T10:30:00Z'),
        postContactObservation: 'Price bounced sharply from 1.0810, now trading at 1.0830. Bullish momentum confirmed.',
      },
    },
    outputs: {
      stepId: 'poi_contact' as const,
      data: {
        contactStatus: 'CONTACT_MADE',
        contactPriceLevel: 1.0810,
        priceActionAtContact: 'Bullish engulfing candle at demand zone',
      },
    },
  };
}

function opposingMoveData() {
  return {
    inputs: {
      stepId: 'opposing_move' as const,
      data: {
        opposingMoveDirection: 'BULLISH',
        opposingMoveMagnitude: 'Approximately 30 pips in favor of bias',
        opposingMovePriceAction: 'No opposing move — price continued in direction of bias after POI contact. Momentum is strongly bullish.',
        opposingMoveConfirmed: true,
        movingToLowerTimeframe: true,
      },
    },
    outputs: {
      stepId: 'opposing_move' as const,
      data: {
        opposingMoveDirection: 'BULLISH',
        opposingMoveMagnitude: '30 pips in favor of bias',
        opposingMoveConfirmed: true,
        movingToLowerTimeframe: true,
      },
    },
  };
}

function dropToM15Data() {
  return {
    inputs: {
      stepId: 'drop_to_m15_m30' as const,
      data: {
        lowerTimeframe: 'M15',
        lowerTimeframeStructure: 'Clear impulsive move up with retracement holding above prior swing low. Micro-structure is bullish.',
        alignmentCheck: 'ALIGNED',
        executableLevelIdentified: true,
      },
    },
    outputs: {
      stepId: 'drop_to_m15_m30' as const,
      data: {
        lowerTimeframe: 'M15',
        lowerTimeframeStructure: 'Bullish micro-structure with higher lows',
        alignmentCheck: 'ALIGNED',
        executableLevelIdentified: true,
      },
    },
  };
}

function floorsAndCeilingsData() {
  return {
    inputs: {
      stepId: 'floors_and_ceilings' as const,
      data: {
        floors: [
          { price: 1.0800, strength: 'STRONG', type: 'SWING_LOW', description: 'Major swing low — demand zone floor' },
          { price: 1.0815, strength: 'MODERATE', type: 'ORDER_BLOCK', description: 'Bullish order block within demand zone' },
        ],
        ceilings: [
          { price: 1.0850, strength: 'MODERATE', type: 'SWING_HIGH', description: 'Near-term resistance' },
          { price: 1.0880, strength: 'STRONG', type: 'LIQUIDITY_LEVEL', description: 'Liquidity above previous high' },
        ],
        currentPositionRelativeToLevels: 'Price is between 1.0815 (floor) and 1.0850 (ceiling), approaching the ceiling.',
      },
    },
    outputs: {
      stepId: 'floors_and_ceilings' as const,
      data: {
        floors: [
          { price: 1.0800, strength: 'STRONG', type: 'SWING_LOW', description: 'Major floor' },
          { price: 1.0815, strength: 'MODERATE', type: 'ORDER_BLOCK', description: 'Bullish OB' },
        ],
        ceilings: [
          { price: 1.0850, strength: 'MODERATE', type: 'SWING_HIGH', description: 'Near-term resistance' },
          { price: 1.0880, strength: 'STRONG', type: 'LIQUIDITY_LEVEL', description: 'Liquidity above' },
        ],
        currentPositionRelativeToLevels: 'Between 1.0815 and 1.0850, approaching ceiling.',
      },
    },
  };
}

function structuralShiftData() {
  return {
    inputs: {
      stepId: 'structural_shift' as const,
      data: {
        marketStructurePriorToShift: 'Consolidation between 1.0800-1.0850 after impulsive move up from 1.0770.',
        shiftIdentification: 'Price broke above 1.0850 with momentum, suggesting continuation of bullish structure.',
        shiftType: 'BOS',
        levelBroken: '1.0850 — near-term swing high',
        shiftDescription: 'Market broke above the consolidation ceiling (1.0850), indicating bullish continuation. Break of structure confirmed.',
        directionOfShift: 'BULLISH',
      },
    },
    outputs: {
      stepId: 'structural_shift' as const,
      data: {
        shiftType: 'BOS',
        levelBroken: '1.0850',
        shiftDescription: 'Bullish BOS confirmed above consolidation',
        directionOfShift: 'BULLISH',
      },
    },
  };
}

function breakConfirmationData() {
  return {
    inputs: {
      stepId: 'break_confirmation' as const,
      data: {
        breakConfirmed: true,
        breakEvidence: 'Candle closed firmly above 1.0850 with above-average volume. The break held for 3 consecutive candles.',
        breakQuality: 'STRONG',
        candleCloseBeyondLevel: 'CLOSED_ABOVE',
        timeSinceBreak: 'WITHIN_3_CANDLES',
      },
    },
    outputs: {
      stepId: 'break_confirmation' as const,
      data: {
        breakConfirmed: true,
        breakQuality: 'STRONG',
        candleCloseBeyondLevel: 'CLOSED_ABOVE',
      },
    },
  };
}

function retestConfirmationData() {
  return {
    inputs: {
      stepId: 'retest_confirmation' as const,
      data: {
        retestOccurred: 'RETEST_OCCURRED',
        levelRetested: '1.0850 — previous resistance now support',
        retestPriceAction: 'Price retraced to 1.0850 and formed a bullish hammer candle. Buying pressure absorbed selling.',
        retestQuality: 'CLEAN',
        levelRoleFlipped: 'RESISTANCE_TURNED_SUPPORT',
        confirmation: true,
      },
    },
    outputs: {
      stepId: 'retest_confirmation' as const,
      data: {
        retestOccurred: 'RETEST_OCCURRED',
        levelRetested: '1.0850',
        retestQuality: 'CLEAN',
        levelRoleFlipped: 'RESISTANCE_TURNED_SUPPORT',
        confirmation: true,
      },
    },
  };
}

function rejectionConfirmationData() {
  return {
    inputs: {
      stepId: 'rejection_confirmation' as const,
      data: {
        rejectionObserved: 'REJECTION_NOT_OBSERVED',
        rejectionEvidence: 'No bearish rejection at the level. Retest was clean with bullish price action continuing upward.',
        rejectionQuality: null,
        rejectionDirection: 'BULLISH',
        rejectionConfirmation: false,
        readyForEntry: true,
      },
    },
    outputs: {
      stepId: 'rejection_confirmation' as const,
      data: {
        rejectionObserved: 'REJECTION_NOT_OBSERVED',
        rejectionQuality: null,
        rejectionDirection: 'BULLISH',
        rejectionConfirmation: false,
        readyForEntry: true,
      },
    },
  };
}

function tradeEntryData() {
  return {
    inputs: {
      stepId: 'trade_entry' as const,
      data: {
        entryPrice: 1.0860,
        positionDirection: 'LONG',
        positionSize: '0.5 lots (50,000 units)',
        stopLossPrice: 1.0820,
        stopLossBasis: 'Below the demand zone (1.0800-1.0820). If price returns here, the trade idea is invalid.',
        takeProfitPrice: 1.0980,
        takeProfitBasis: 'Next major resistance level. Also 2:1 risk-reward ratio.',
        entryTimestamp: new Date('2024-03-15T14:00:00Z'),
        entryRationale: 'All 13 conditions met: bullish HTF bias, POI contacted, no opposing move, M15 aligned, BOS confirmed, clean retest, no rejection. Long at 1.0860.',
      },
    },
    outputs: {
      stepId: 'trade_entry' as const,
      data: {
        entryPrice: 1.0860,
        positionDirection: 'LONG',
        positionSize: '0.5 lots (50,000 units)',
        stopLossPrice: 1.0820,
        stopLossBasis: 'Below demand zone',
        takeProfitPrice: 1.0980,
        takeProfitBasis: 'Next major resistance',
        entryTimestamp: new Date('2024-03-15T14:00:00Z').toISOString(),
        entryRationale: 'Bullish confluence at demand zone retest',
      },
    },
  };
}

function scalpVsHoldData() {
  return {
    inputs: {
      stepId: 'scalp_vs_hold' as const,
      data: {
        managementDecision: 'HOLD',
        decisionRationale: 'Strong trend structure and alignment confirm hold scenario. Multiple timeframe confluence supports holding for larger move.',
        scalpTarget: null,
        holdTargetRange: '1.0950-1.0980',
        primaryExitCriteria: 'Price reaching take profit target (1.0980) OR clear reversal signal on M15.',
        adjustmentPlan: 'Move stop loss to breakeven at 1.0865 once price reaches 1.0900. Trail 50% at 1.0950.',
      },
    },
    outputs: {
      stepId: 'scalp_vs_hold' as const,
      data: {
        managementDecision: 'HOLD',
        decisionRationale: 'Strong trend supports hold for full target',
        primaryExitCriteria: 'TP target at 1.0980 or reversal on M15',
      },
    },
  };
}

function journalData() {
  return {
    inputs: {
      stepId: 'journal_and_score' as const,
      data: {
        sessionOutcome: 'PROFITABLE',
        processReflection: 'Followed the SIT process diligently. All confirmations were present before entry. Good patience waiting for retest.',
        emotionalState: 'Calm and confident throughout the process',
        whatWentWell: 'Waited for all confirmations. Did not FOMO into the break. Let the retest play out.',
        whatToImprove: 'Entry execution could be tighter — entered 10 pips above the retest level. Could improve entry precision.',
        keyLesson: 'Patience in waiting for the retest confirmation paid off. The clean retest provided a high-probability entry.',
      },
    },
    outputs: {
      stepId: 'journal_and_score' as const,
      data: {
        sessionOutcome: 'PROFITABLE',
        processReflection: 'Diligently followed SIT process with patience',
        emotionalState: 'Calm and confident',
        whatWentWell: 'Waited for all confirmations without FOMO',
        whatToImprove: 'Entry execution precision could be tighter',
        keyLesson: 'Patience during retest provides highest probability entries',
      },
    },
  };
}

const STEP_DATA: Record<string, () => { inputs: Record<string, unknown>; outputs: Record<string, unknown> }> = {
  htf_bias: htfBiasData,
  htf_poi: htfPoiData,
  poi_contact: poiContactData,
  opposing_move: opposingMoveData,
  drop_to_m15_m30: dropToM15Data,
  floors_and_ceilings: floorsAndCeilingsData,
  structural_shift: structuralShiftData,
  break_confirmation: breakConfirmationData,
  retest_confirmation: retestConfirmationData,
  rejection_confirmation: rejectionConfirmationData,
  trade_entry: tradeEntryData,
  scalp_vs_hold: scalpVsHoldData,
  journal_and_score: journalData,
};

const WORKFLOW_STEPS = [
  'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
  'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
  'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
  'trade_entry', 'scalp_vs_hold', 'journal_and_score',
];

// ============================================================
// Tests
// ============================================================

describe('Integration: Bullish Full Workflow (13 steps)', () => {
  it('completes all 13 steps and finishes the session', () => {
    const app = createApplication();
    const sm = app.getStateManager();

    // Create session
    const createResult = sm.createSession(InstrumentType.VIX75, 'H1');
    expect(createResult.success).toBe(true);
    if (!createResult.success) return;
    const sessionId = createResult.data.sessionId;

    // Walk through all 13 steps
    for (const stepId of WORKFLOW_STEPS) {
      const data = STEP_DATA[stepId]();

      // Start the step
      const startResult = sm.startStep(sessionId, stepId as any);
      expect(startResult.success).toBe(true);

      // Complete the step
      const completeResult = sm.completeStep(sessionId, stepId as any, data.inputs, data.outputs);
      expect(completeResult.success).toBe(true);
    }

    // Load the completed session and check final state
    const loaded = sm.loadSession(sessionId);
    expect(loaded).toBe(true);

    const appState = sm.getApplicationState();
    expect(appState.sessionList).toHaveLength(1);
    const session = appState.activeSession;
    expect(session).not.toBeNull();
    if (!session) return;

    expect(session.status).toBe('COMPLETED');
    expect(session.currentStepNumber).toBe(13);

    // All steps should be COMPLETED
    for (const step of session.steps) {
      expect(step.status).toBe('COMPLETED');
    }

    // Score should be present
    expect(session.score).not.toBeNull();
    if (session.score) {
      expect(session.score.totalScore).toBeGreaterThanOrEqual(0);
      expect(session.score.workflowComplianceScore).toBeGreaterThanOrEqual(0);
      expect(session.score.processAdherenceScore).toBeGreaterThanOrEqual(0);
      expect(session.score.bucketLabel).toBeDefined();
    }

    // Journal entries are created separately via createJournalEntry command,
    // not automatically when completing step 13 (journal_and_score).
    // Step 13 completion does record the step's inputs/outputs though.
  });

  it('maintains correct progress throughout the workflow', () => {
    const app = createApplication();
    const sm = app.getStateManager();

    const createResult = sm.createSession(InstrumentType.VIX75, 'H1');
    expect(createResult.success).toBe(true);
    if (!createResult.success) return;
    const sessionId = createResult.data.sessionId;

    // Complete steps 1-5 and check progress at each step
    for (let i = 0; i < 5; i++) {
      const stepId = WORKFLOW_STEPS[i];
      const data = STEP_DATA[stepId]();

      sm.startStep(sessionId, stepId as any);
      const result = sm.completeStep(sessionId, stepId as any, data.inputs, data.outputs);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.completedSteps).toBe(i + 1);
        expect(result.data.totalSteps).toBe(13);
        expect(result.data.currentStepNumber).toBe(Math.min(i + 2, 13));
      }
    }
  });

  it('correctly calculates scores for a bullish session', () => {
    const app = createApplication();
    const sm = app.getStateManager();

    const createResult = sm.createSession(InstrumentType.VIX75, 'H1');
    expect(createResult.success).toBe(true);
    if (!createResult.success) return;
    const sessionId = createResult.data.sessionId;

    for (const stepId of WORKFLOW_STEPS) {
      const data = STEP_DATA[stepId]();
      sm.startStep(sessionId, stepId as any);
      sm.completeStep(sessionId, stepId as any, data.inputs, data.outputs);
    }

    sm.loadSession(sessionId);
    const session = sm.getApplicationState().activeSession;
    expect(session).not.toBeNull();
    if (!session) return;

    expect(session.score).not.toBeNull();
    if (session.score) {
      // A perfect workflow with no invalidations should score well
      expect(session.score.invalidationPenalty).toBe(0);
      expect(session.score.totalScore).toBeGreaterThan(60);
    }
  });
});
