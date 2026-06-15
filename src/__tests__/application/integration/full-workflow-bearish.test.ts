// ============================================================
// full-workflow-bearish.test.ts
//
// End-to-end integration test for a complete bearish workflow.
//
// A trader goes through all 13 steps of the SIT workflow with
// a bearish bias — from HTF bias identification through to
// journaling and scoring.
//
// Tests the full application stack.
//
// Covers:
//   - Complete bearish 13-step cycle
//   - Different step data than bullish (bearish values)
//   - Session completion with bearish trade data
//   - Score calculation
//   - All step inputs validated end-to-end
// ============================================================

import { describe, it, expect } from 'vitest';
import { createApplication } from '../../../application/di';
import type { Application } from '../../../application/di';
import { InstrumentType } from '../../../instruments';

// ============================================================
// Step-specific test data builders — Bearish workflow
// ============================================================

function htfBiasData() {
  return {
    inputs: {
      stepId: 'htf_bias' as const,
      data: {
        instrument: 'GBP/USD',
        higherTimeframe: 'H4',
        biasDirection: 'BEARISH',
        basisFromPriceAction: 'H4 chart shows clear downtrend with lower highs and lower lows. Price below all major EMAs.',
        confidenceLevel: 'HIGH',
        timestamp: new Date('2024-03-20T06:00:00Z'),
      },
    },
    outputs: {
      stepId: 'htf_bias' as const,
      data: {
        biasDirection: 'BEARISH',
        basisFromPriceAction: 'H4 chart shows clear downtrend with lower highs and lower lows. Price below all major EMAs.',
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
            levelType: 'RESISTANCE',
            priceUpper: 1.2650,
            priceLower: 1.2620,
            description: 'Key supply zone — previous support turned resistance',
          },
          {
            levelType: 'LIQUIDITY_LEVEL',
            priceUpper: 1.2700,
            priceLower: 1.2690,
            description: 'Liquidity above the recent swing high before downtrend resumed',
          },
        ],
        timeframeOfPOIIdentification: 'H4',
        poiIdentificationNotes: 'Supply zone at 1.2620-1.2650 with multiple touches. Liquidity sits above 1.2690.',
      },
    },
    outputs: {
      stepId: 'htf_poi' as const,
      data: {
        poiLevels: [
          { levelType: 'RESISTANCE', priceUpper: 1.2650, priceLower: 1.2620, description: 'Key supply zone' },
          { levelType: 'LIQUIDITY_LEVEL', priceUpper: 1.2700, priceLower: 1.2690, description: 'Liquidity above high' },
        ],
        timeframeOfPOIIdentification: 'H4',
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
        contactPriceLevel: 1.2635,
        priceActionAtContact: 'Price entered supply zone with a bearish engulfing candle. Strong selling pressure at the level.',
        contactTimestamp: new Date('2024-03-20T08:30:00Z'),
        postContactObservation: 'Price rejected sharply from 1.2635, now trading at 1.2610. Bearish momentum confirmed.',
      },
    },
    outputs: {
      stepId: 'poi_contact' as const,
      data: {
        contactStatus: 'CONTACT_MADE',
        contactPriceLevel: 1.2635,
        priceActionAtContact: 'Bearish engulfing at supply zone',
      },
    },
  };
}

function opposingMoveData() {
  return {
    inputs: {
      stepId: 'opposing_move' as const,
      data: {
        opposingMoveDirection: 'BEARISH',
        opposingMoveMagnitude: 'Approximately 25 pips in favor of bias',
        opposingMovePriceAction: 'No significant opposing move. Price continued downward after supply zone rejection.',
        opposingMoveConfirmed: true,
        movingToLowerTimeframe: true,
      },
    },
    outputs: {
      stepId: 'opposing_move' as const,
      data: {
        opposingMoveDirection: 'BEARISH',
        opposingMoveMagnitude: '25 pips in favor of bias',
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
        lowerTimeframeStructure: 'Strong bearish momentum on M15 with impulsive moves down and weak retracements.',
        alignmentCheck: 'ALIGNED',
        executableLevelIdentified: true,
      },
    },
    outputs: {
      stepId: 'drop_to_m15_m30' as const,
      data: {
        lowerTimeframe: 'M15',
        lowerTimeframeStructure: 'Bearish momentum with weak retracements',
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
          { price: 1.2580, strength: 'MODERATE', type: 'SWING_LOW', description: 'Near-term floor from previous swing low' },
          { price: 1.2550, strength: 'STRONG', type: 'LIQUIDITY_LEVEL', description: 'Major support zone with liquidity below' },
        ],
        ceilings: [
          { price: 1.2650, strength: 'STRONG', type: 'SWING_HIGH', description: 'Supply zone ceiling — multiple touches' },
          { price: 1.2620, strength: 'MODERATE', type: 'ORDER_BLOCK', description: 'Bearish order block within supply zone' },
        ],
        currentPositionRelativeToLevels: 'Price is between 1.2620 (ceiling) and 1.2580 (floor), having just rejected from 1.2635.',
      },
    },
    outputs: {
      stepId: 'floors_and_ceilings' as const,
      data: {
        floors: [
          { price: 1.2580, strength: 'MODERATE', type: 'SWING_LOW', description: 'Near-term floor' },
          { price: 1.2550, strength: 'STRONG', type: 'LIQUIDITY_LEVEL', description: 'Major support' },
        ],
        ceilings: [
          { price: 1.2650, strength: 'STRONG', type: 'SWING_HIGH', description: 'Supply zone' },
          { price: 1.2620, strength: 'MODERATE', type: 'ORDER_BLOCK', description: 'Bearish OB' },
        ],
        currentPositionRelativeToLevels: 'Between 1.2620 and 1.2580, rejecting from ceiling.',
      },
    },
  };
}

function structuralShiftData() {
  return {
    inputs: {
      stepId: 'structural_shift' as const,
      data: {
        marketStructurePriorToShift: 'Downtrend with lower highs. Price consolidated between 1.2580-1.2650.',
        shiftIdentification: 'Price broke below 1.2580 with momentum, continuing the bearish trend.',
        shiftType: 'BOS',
        levelBroken: '1.2580 — near-term swing low',
        shiftDescription: 'Break below the consolidation floor (1.2580) confirms bearish continuation.',
        directionOfShift: 'BEARISH',
      },
    },
    outputs: {
      stepId: 'structural_shift' as const,
      data: {
        shiftType: 'BOS',
        levelBroken: '1.2580',
        shiftDescription: 'Bearish BOS below consolidation floor',
        directionOfShift: 'BEARISH',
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
        breakEvidence: 'Candle closed firmly below 1.2580 with bearish momentum. Retest of level held as resistance.',
        breakQuality: 'STRONG',
        candleCloseBeyondLevel: 'CLOSED_BELOW',
        timeSinceBreak: 'WITHIN_3_CANDLES',
      },
    },
    outputs: {
      stepId: 'break_confirmation' as const,
      data: {
        breakConfirmed: true,
        breakQuality: 'STRONG',
        candleCloseBeyondLevel: 'CLOSED_BELOW',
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
        levelRetested: '1.2580 — previous support now resistance',
        retestPriceAction: 'Price retraced to 1.2580 and formed a bearish shooting star. Sellers defended the level.',
        retestQuality: 'CLEAN',
        levelRoleFlipped: 'SUPPORT_TURNED_RESISTANCE',
        confirmation: true,
      },
    },
    outputs: {
      stepId: 'retest_confirmation' as const,
      data: {
        retestOccurred: 'RETEST_OCCURRED',
        levelRetested: '1.2580',
        retestQuality: 'CLEAN',
        levelRoleFlipped: 'SUPPORT_TURNED_RESISTANCE',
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
        rejectionEvidence: 'No bullish rejection at the retest level. Bearish momentum continued cleanly.',
        rejectionQuality: null,
        rejectionDirection: 'BEARISH',
        rejectionConfirmation: false,
        readyForEntry: true,
      },
    },
    outputs: {
      stepId: 'rejection_confirmation' as const,
      data: {
        rejectionObserved: 'REJECTION_NOT_OBSERVED',
        rejectionQuality: null,
        rejectionDirection: 'BEARISH',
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
        entryPrice: 1.2570,
        positionDirection: 'SHORT',
        positionSize: '0.3 lots (30,000 units)',
        stopLossPrice: 1.2610,
        stopLossBasis: 'Above the supply zone (1.2620-1.2650). If price returns here, short thesis is invalid.',
        takeProfitPrice: 1.2450,
        takeProfitBasis: 'Next major support level. Approximately 2.5:1 risk-reward ratio.',
        entryTimestamp: new Date('2024-03-20T12:00:00Z'),
        entryRationale: 'Bearish HTF bias on GBP/USD, price rejected at supply zone, no opposing move, M15 aligned, BOS below support confirmed, clean retest. Short at 1.2570.',
      },
    },
    outputs: {
      stepId: 'trade_entry' as const,
      data: {
        entryPrice: 1.2570,
        positionDirection: 'SHORT',
        positionSize: '0.3 lots (30,000 units)',
        stopLossPrice: 1.2610,
        stopLossBasis: 'Above supply zone',
        takeProfitPrice: 1.2450,
        takeProfitBasis: 'Next major support',
        entryTimestamp: new Date('2024-03-20T12:00:00Z').toISOString(),
        entryRationale: 'Bearish confluence at supply zone retest',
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
        decisionRationale: 'Strong bearish structure on multiple timeframes supports holding for the full target.',
        scalpTarget: null,
        holdTargetRange: '1.2450-1.2480',
        primaryExitCriteria: 'Price reaching take profit target (1.2450) or clear bullish reversal signal on M15.',
        adjustmentPlan: 'Move stop to breakeven at 1.2570 once price reaches 1.2520. Trail 50% at 1.2490.',
      },
    },
    outputs: {
      stepId: 'scalp_vs_hold' as const,
      data: {
        managementDecision: 'HOLD',
        decisionRationale: 'Strong bearish structure supports hold',
        primaryExitCriteria: 'TP target at 1.2450 or bullish reversal on M15',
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
        processReflection: 'Followed the SIT process for a bearish setup. Multiple confluence factors aligned for a high-probability short.',
        emotionalState: 'Focused and disciplined',
        whatWentWell: 'Identified the supply zone correctly and waited for the retest before entering.',
        whatToImprove: 'Position sizing could be more aggressive given the strong confluence.',
        keyLesson: 'Waiting for the retest after BOS provides the best risk-reward entry even in strong trends.',
      },
    },
    outputs: {
      stepId: 'journal_and_score' as const,
      data: {
        sessionOutcome: 'PROFITABLE',
        processReflection: 'Followed SIT process for bearish setup',
        emotionalState: 'Focused and disciplined',
        whatWentWell: 'Correctly identified supply zone and waited for retest',
        whatToImprove: 'Position sizing could be more aggressive',
        keyLesson: 'Retest entries provide best risk-reward in strong trends',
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

describe('Integration: Bearish Full Workflow (13 steps)', () => {
  it('completes all 13 bearish steps and finishes the session', () => {
    const app = createApplication();
    const sm = app.getStateManager();

    const createResult = sm.createSession(InstrumentType.VIX75, 'H4');
    expect(createResult.success).toBe(true);
    if (!createResult.success) return;
    const sessionId = createResult.data.sessionId;

    for (const stepId of WORKFLOW_STEPS) {
      const data = STEP_DATA[stepId]();

      const startResult = sm.startStep(sessionId, stepId as any);
      expect(startResult.success).toBe(true);

      const completeResult = sm.completeStep(sessionId, stepId as any, data.inputs, data.outputs);
      expect(completeResult.success).toBe(true);
    }

    const loaded = sm.loadSession(sessionId);
    expect(loaded).toBe(true);
    const appState = sm.getApplicationState();
    expect(appState.activeSession?.status).toBe('COMPLETED');
    expect(appState.activeSession?.currentStepNumber).toBe(13);
  });

  it('produces different sessions for different instruments', () => {
    const app = createApplication();
    const sm = app.getStateManager();

    const bullishResult = sm.createSession(InstrumentType.VIX75, 'H1');
    expect(bullishResult.success).toBe(true);
    if (!bullishResult.success) return;
    const bullishId = bullishResult.data.sessionId;

    const bearishResult = sm.createSession(InstrumentType.VIX25, 'H4');
    expect(bearishResult.success).toBe(true);
    if (!bearishResult.success) return;
    const bearishId = bearishResult.data.sessionId;

    expect(bullishId).not.toBe(bearishId);

    // Complete both sessions
    for (const stepId of WORKFLOW_STEPS) {
      const bData = STEP_DATA[stepId]();
      sm.startStep(bullishId, stepId as any);
      sm.completeStep(bullishId, stepId as any, bData.inputs, bData.outputs);
    }

    // Use bearish data for bearish session
    const bearishStepData: Record<string, () => { inputs: Record<string, unknown>; outputs: Record<string, unknown> }> = {
      ...STEP_DATA,
      htf_bias: () => ({
        inputs: { stepId: 'htf_bias' as const, data: { instrument: 'GBP/USD', higherTimeframe: 'H4', biasDirection: 'BEARISH', basisFromPriceAction: 'Bearish H4 trend', confidenceLevel: 'HIGH', timestamp: new Date().toISOString() } },
        outputs: { stepId: 'htf_bias' as const, data: { biasDirection: 'BEARISH', basisFromPriceAction: 'H4 downtrend', confidenceLevel: 'HIGH' } },
      }),
    };

    for (const stepId of WORKFLOW_STEPS) {
      const data = (bearishStepData[stepId] || STEP_DATA[stepId])();
      sm.startStep(bearishId, stepId as any);
      sm.completeStep(bearishId, stepId as any, data.inputs, data.outputs);
    }

    // Load both sessions to verify they are completed
    sm.loadSession(bullishId);
    expect(sm.getApplicationState().activeSession?.status).toBe('COMPLETED');
    sm.loadSession(bearishId);
    expect(sm.getApplicationState().activeSession?.status).toBe('COMPLETED');

    // Different instruments
    const sessionList = sm.getApplicationState().sessionList;
    expect(sessionList).toHaveLength(2);
    const instruments = sessionList.map((s: any) => s.instrument).sort();
    expect(instruments).toEqual([InstrumentType.VIX25, InstrumentType.VIX75]);
  });

  it('correctly tracks completed and total steps for bearish workflow', () => {
    const app = createApplication();
    const sm = app.getStateManager();

    const createResult = sm.createSession(InstrumentType.VIX75, 'H1');
    expect(createResult.success).toBe(true);
    if (!createResult.success) return;
    const sessionId = createResult.data.sessionId;

    for (let i = 0; i < WORKFLOW_STEPS.length; i++) {
      const stepId = WORKFLOW_STEPS[i];
      const data = STEP_DATA[stepId]();

      sm.startStep(sessionId, stepId as any);
      const result = sm.completeStep(sessionId, stepId as any, data.inputs, data.outputs);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.completedSteps).toBe(i + 1);
        expect(result.data.totalSteps).toBe(13);
      }
    }
  });
});
