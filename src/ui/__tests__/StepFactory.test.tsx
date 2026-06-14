import React from 'react';
import { describe, it, expect } from 'vitest';
import { getStepFormComponent, getStepOutputs } from '../components/steps/StepFactory';

describe('StepFactory', () => {
  it('returns a component for every step ID', () => {
    const stepIds = [
      'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
      'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
      'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
      'trade_entry', 'scalp_vs_hold', 'journal_and_score',
    ];

    for (const stepId of stepIds) {
      const Component = getStepFormComponent(stepId);
      expect(Component).not.toBeNull();
      expect(typeof Component).toBe('function');
    }
  });

  it('returns null for unknown step ID', () => {
    const Component = getStepFormComponent('non_existent_step');
    expect(Component).toBeNull();
  });

  it('getStepOutputs returns correct keys for htf_bias', () => {
    const values = {
      biasDirection: 'BULLISH',
      basisFromPriceAction: 'Strong uptrend with higher highs',
      confidenceLevel: 'HIGH',
    };
    const outputs = getStepOutputs('htf_bias', values);
    expect(outputs).toEqual({
      biasDirection: 'BULLISH',
      basisFromPriceAction: 'Strong uptrend with higher highs',
      confidenceLevel: 'HIGH',
    });
  });

  it('getStepOutputs returns correct keys for trade_entry', () => {
    const values = {
      entryPrice: 1.1050,
      positionDirection: 'LONG',
      positionSize: '0.5 lots',
      stopLossPrice: 1.1000,
      stopLossBasis: 'Below support',
      takeProfitPrice: 1.1150,
      takeProfitBasis: 'Next resistance',
      entryTimestamp: new Date().toISOString(),
      entryRationale: 'Clear breakout with momentum',
    };
    const outputs = getStepOutputs('trade_entry', values);
    expect(outputs.entryPrice).toBe(1.1050);
    expect(outputs.positionDirection).toBe('LONG');
    expect(outputs.entryRationale).toBe('Clear breakout with momentum');
  });

  it('getStepOutputs returns empty object for unknown step ID', () => {
    const outputs = getStepOutputs('unknown_step', { someKey: 'value' });
    expect(outputs).toEqual({});
  });

  it('getStepOutputs filters only output keys for journal_and_score', () => {
    const values = {
      sessionOutcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
      processReflection: 'Good discipline',
      emotionalState: 'Calm',
      whatWentWell: 'Followed the plan',
      whatToImprove: 'Entry timing',
      keyLesson: 'Patience pays off',
    };
    const outputs = getStepOutputs('journal_and_score', values);
    expect(Object.keys(outputs)).toEqual([
      'sessionOutcome',
      'processReflection',
      'emotionalState',
      'whatWentWell',
      'whatToImprove',
      'keyLesson',
    ]);
  });
});
