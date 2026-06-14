import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowProgressBar } from '../components/workflow/WorkflowProgressBar';
import { WorkflowStepCard } from '../components/workflow/WorkflowStepCard';

describe('Accessibility — Workflow', () => {
  describe('Progress bar attributes', () => {
    it('renders with role="progressbar"', () => {
      render(<WorkflowProgressBar completedSteps={5} totalSteps={13} />);
      const bar = screen.getByTestId('progress-bar-fill');
      expect(bar.getAttribute('role')).toBe('progressbar');
    });

    it('has correct aria-valuenow', () => {
      render(<WorkflowProgressBar completedSteps={7} totalSteps={13} />);
      const bar = screen.getByTestId('progress-bar-fill');
      expect(bar.getAttribute('aria-valuenow')).toBe('7');
    });

    it('has aria-valuemin={0}', () => {
      render(<WorkflowProgressBar completedSteps={3} totalSteps={13} />);
      const bar = screen.getByTestId('progress-bar-fill');
      expect(bar.getAttribute('aria-valuemin')).toBe('0');
    });

    it('has aria-valuemax={totalSteps}', () => {
      render(<WorkflowProgressBar completedSteps={3} totalSteps={13} />);
      const bar = screen.getByTestId('progress-bar-fill');
      expect(bar.getAttribute('aria-valuemax')).toBe('13');
    });

    it('has aria-label for progress', () => {
      render(<WorkflowProgressBar completedSteps={0} totalSteps={13} />);
      const bar = screen.getByTestId('progress-bar-fill');
      expect(bar.getAttribute('aria-label')).toBe('Workflow progress');
    });
  });

  describe('Step card aria-current', () => {
    it('sets aria-current="step" on selected step', () => {
      const stepDTO = { stepId: 'htf_bias', sequenceNumber: 1, title: 'HTF Bias', status: 'IN_PROGRESS' };
      render(<WorkflowStepCard step={stepDTO as any} isSelected={true} onClick={vi.fn()} />);
      const card = screen.getByRole('button');
      expect(card.getAttribute('aria-current')).toBe('step');
    });

    it('does not set aria-current on non-selected step', () => {
      const stepDTO = { stepId: 'htf_bias', sequenceNumber: 1, title: 'HTF Bias', status: 'AVAILABLE' };
      render(<WorkflowStepCard step={stepDTO as any} isSelected={false} onClick={vi.fn()} />);
      const card = screen.getByRole('button');
      expect(card.getAttribute('aria-current')).toBeFalsy();
    });
  });

  describe('Step card aria-disabled', () => {
    it('sets aria-disabled on LOCKED step', () => {
      const stepDTO = { stepId: 'htf_poi', sequenceNumber: 2, title: 'HTF POI', status: 'LOCKED' };
      render(<WorkflowStepCard step={stepDTO as any} isSelected={false} onClick={vi.fn()} />);
      const card = screen.getByRole('button');
      expect(card.getAttribute('aria-disabled')).toBe('true');
    });

    it('does not set aria-disabled on AVAILABLE step', () => {
      const stepDTO = { stepId: 'htf_bias', sequenceNumber: 1, title: 'HTF Bias', status: 'AVAILABLE' };
      render(<WorkflowStepCard step={stepDTO as any} isSelected={false} onClick={vi.fn()} />);
      const card = screen.getByRole('button');
      expect(card.getAttribute('aria-disabled')).toBeFalsy();
    });
  });

  describe('Step card aria-label', () => {
    it('includes step title and status in aria-label', () => {
      const stepDTO = { stepId: 'htf_bias', sequenceNumber: 1, title: 'HTF Bias', status: 'COMPLETED' };
      render(<WorkflowStepCard step={stepDTO as any} isSelected={false} onClick={vi.fn()} />);
      const card = screen.getByRole('button');
      const label = card.getAttribute('aria-label');
      expect(label).toContain('HTF Bias');
      expect(label).toContain('COMPLETED');
    });
  });

  describe('Step card data-status', () => {
    it('includes data-status attribute', () => {
      const stepDTO = { stepId: 'htf_bias', sequenceNumber: 1, title: 'HTF Bias', status: 'COMPLETED' };
      render(<WorkflowStepCard step={stepDTO as any} isSelected={false} onClick={vi.fn()} />);
      const card = screen.getByRole('button');
      expect(card.getAttribute('data-status')).toBe('completed');
    });
  });
});
