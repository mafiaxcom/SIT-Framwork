// ============================================================
// src/ui/components/steps/StepFactory.tsx
//
// Step factory — routes to the correct step form component
// based on step.stepId.
//
// Architectural compliance:
//   - Pure routing — no business logic
//   - No domain access
//   - Each step form handles its own inputs/outputs
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { HtfBiasForm } from './HtfBiasForm';
import { HtfPoiForm } from './HtfPoiForm';
import { PoiContactForm } from './PoiContactForm';
import { OpposingMoveForm } from './OpposingMoveForm';
import { DropToLowerTimeframeForm } from './DropToLowerTimeframeForm';
import { FloorsAndCeilingsForm } from './FloorsAndCeilingsForm';
import { StructuralShiftForm } from './StructuralShiftForm';
import { BreakConfirmationForm } from './BreakConfirmationForm';
import { RetestConfirmationForm } from './RetestConfirmationForm';
import { RejectionConfirmationForm } from './RejectionConfirmationForm';
import { TradeEntryForm } from './TradeEntryForm';
import { ScalpVsHoldForm } from './ScalpVsHoldForm';
import { JournalAndScoreForm } from './JournalAndScoreForm';

/**
 * Returns the step form component for the given step ID.
 */
export function getStepFormComponent(stepId: string): React.ComponentType<StepFormProps> | null {
  switch (stepId) {
    case 'htf_bias': return HtfBiasForm;
    case 'htf_poi': return HtfPoiForm;
    case 'poi_contact': return PoiContactForm;
    case 'opposing_move': return OpposingMoveForm;
    case 'drop_to_m15_m30': return DropToLowerTimeframeForm;
    case 'floors_and_ceilings': return FloorsAndCeilingsForm;
    case 'structural_shift': return StructuralShiftForm;
    case 'break_confirmation': return BreakConfirmationForm;
    case 'retest_confirmation': return RetestConfirmationForm;
    case 'rejection_confirmation': return RejectionConfirmationForm;
    case 'trade_entry': return TradeEntryForm;
    case 'scalp_vs_hold': return ScalpVsHoldForm;
    case 'journal_and_score': return JournalAndScoreForm;
    default: return null;
  }
}

/**
 * Returns step-specific output field keys extracted from form values.
 * Each step defines which fields from the form values constitute its outputs.
 */
export function getStepOutputs(stepId: string, values: Record<string, unknown>): Record<string, unknown> {
  switch (stepId) {
    case 'htf_bias':
      return {
        biasDirection: values.biasDirection,
        basisFromPriceAction: values.basisFromPriceAction,
        confidenceLevel: values.confidenceLevel,
      };
    case 'htf_poi':
      return {
        poiLevels: values.poiLevels,
        timeframeOfPOIIdentification: values.timeframeOfPOIIdentification,
      };
    case 'poi_contact':
      return {
        contactStatus: values.contactStatus,
        contactPriceLevel: values.contactPriceLevel,
        priceActionAtContact: values.priceActionAtContact,
      };
    case 'opposing_move':
      return {
        opposingMoveDirection: values.opposingMoveDirection,
        opposingMoveMagnitude: values.opposingMoveMagnitude,
        opposingMoveConfirmed: values.opposingMoveConfirmed,
        movingToLowerTimeframe: values.movingToLowerTimeframe,
      };
    case 'drop_to_m15_m30':
      return {
        lowerTimeframe: values.lowerTimeframe,
        lowerTimeframeStructure: values.lowerTimeframeStructure,
        alignmentCheck: values.alignmentCheck,
        executableLevelIdentified: values.executableLevelIdentified,
      };
    case 'floors_and_ceilings':
      return {
        floors: values.floors,
        ceilings: values.ceilings,
        currentPositionRelativeToLevels: values.currentPositionRelativeToLevels,
      };
    case 'structural_shift':
      return {
        shiftType: values.shiftType,
        levelBroken: values.levelBroken,
        shiftDescription: values.shiftDescription,
        directionOfShift: values.directionOfShift,
      };
    case 'break_confirmation':
      return {
        breakConfirmed: values.breakConfirmed,
        breakQuality: values.breakQuality,
        candleCloseBeyondLevel: values.candleCloseBeyondLevel,
      };
    case 'retest_confirmation':
      return {
        retestOccurred: values.retestOccurred,
        levelRetested: values.levelRetested,
        retestQuality: values.retestQuality,
        levelRoleFlipped: values.levelRoleFlipped,
        confirmation: values.confirmation,
      };
    case 'rejection_confirmation':
      return {
        rejectionObserved: values.rejectionObserved,
        rejectionQuality: values.rejectionQuality,
        rejectionDirection: values.rejectionDirection,
        rejectionConfirmation: values.rejectionConfirmation,
        readyForEntry: values.readyForEntry,
      };
    case 'trade_entry':
      return {
        entryPrice: values.entryPrice,
        positionDirection: values.positionDirection,
        positionSize: values.positionSize,
        stopLossPrice: values.stopLossPrice,
        stopLossBasis: values.stopLossBasis,
        takeProfitPrice: values.takeProfitPrice,
        takeProfitBasis: values.takeProfitBasis,
        entryTimestamp: values.entryTimestamp,
        entryRationale: values.entryRationale,
      };
    case 'scalp_vs_hold':
      return {
        managementDecision: values.managementDecision,
        decisionRationale: values.decisionRationale,
        scalpTarget: values.scalpTarget,
        holdTargetRange: values.holdTargetRange,
        primaryExitCriteria: values.primaryExitCriteria,
      };
    case 'journal_and_score':
      return {
        sessionOutcome: values.sessionOutcome,
        processReflection: values.processReflection,
        emotionalState: values.emotionalState,
        whatWentWell: values.whatWentWell,
        whatToImprove: values.whatToImprove,
        keyLesson: values.keyLesson,
      };
    default:
      return {};
  }
}
