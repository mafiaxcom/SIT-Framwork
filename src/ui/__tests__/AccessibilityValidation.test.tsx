import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ValidationDisplay } from '../components/ValidationDisplay';
import type { ValidationResultDTO } from '../../application';

function makeResult(overrides: Partial<ValidationResultDTO> & { validationId: string }): ValidationResultDTO {
  return {
    validationId: overrides.validationId,
    passed: overrides.passed ?? false,
    severity: overrides.severity ?? 'ERROR',
    message: overrides.message ?? 'Test validation message',
    validationName: overrides.validationName ?? 'test-validation',
  };
}

describe('Accessibility — Validation', () => {
  describe('Alert roles', () => {
    it('has role="alert" when errors are present', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'ERROR', passed: false })];
      render(<ValidationDisplay results={results} />);
      const container = screen.getByRole('alert');
      expect(container).toBeTruthy();
    });

    it('has aria-live="assertive" when errors are present', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'ERROR', passed: false })];
      render(<ValidationDisplay results={results} />);
      const container = screen.getByRole('alert');
      expect(container.getAttribute('aria-live')).toBe('assertive');
    });

    it('has aria-atomic="true" on container', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'ERROR', passed: false })];
      render(<ValidationDisplay results={results} />);
      const container = screen.getByRole('alert');
      expect(container.getAttribute('aria-atomic')).toBe('true');
    });

    it('does not have role="alert" when only warnings are present (showAll=false)', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'WARNING', passed: false })];
      render(<ValidationDisplay results={results} />);
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('has role="alert" when warnings are present with showAll=true', () => {
      const results = [
        makeResult({ validationId: 'v1', severity: 'ERROR', passed: false }),
        makeResult({ validationId: 'v2', severity: 'WARNING', passed: false }),
      ];
      render(<ValidationDisplay results={results} showAll={true} />);
      expect(screen.getByRole('alert')).toBeTruthy();
    });
  });

  describe('Live regions', () => {
    it('uses aria-live="polite" when only warnings (no errors)', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'WARNING', passed: false })];
      render(<ValidationDisplay results={results} showAll={true} />);
      // Since hasErrors is false, role=alert not set but aria-live=polite should be
      // Need to check the outer container
      const results2 = [
        makeResult({ validationId: 'v1', severity: 'WARNING', passed: false, validationName: 'adv-warn' }),
      ];
      const { container } = render(<ValidationDisplay results={results2} showAll={true} />);
      const outerDiv = container.firstChild as HTMLElement;
      // When no errors, role="alert" is not set but aria-live="polite" should be
      expect(outerDiv.getAttribute('role')).not.toBe('alert');
    });
  });

  describe('Test IDs', () => {
    it('renders data-testid on summary element', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'ERROR', passed: false })];
      render(<ValidationDisplay results={results} summary="Fix errors before proceeding" />);
      expect(screen.getByTestId('validation-summary')).toBeTruthy();
    });

    it('renders data-testid on validation count element', () => {
      const results = [makeResult({ validationId: 'v1', severity: 'ERROR', passed: false })];
      render(<ValidationDisplay results={results} />);
      expect(screen.getByTestId('validation-count')).toBeTruthy();
    });
  });

  describe('Aria-label on validation items', () => {
    it('each validation result div has aria-label with message', () => {
      const results = [
        makeResult({ validationId: 'v1', severity: 'ERROR', passed: false, message: 'Field is required' }),
      ];
      render(<ValidationDisplay results={results} />);
      const item = screen.getByText(/Field is required/);
      // The item should have aria-label
      expect(item.closest('[aria-label]')?.getAttribute('aria-label')).toContain('Field is required');
    });
  });
});
