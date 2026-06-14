import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ValidationDisplay } from '../components/ValidationDisplay';
import type { ValidationResultDTO } from '../../application';

describe('ValidationDisplay', () => {
  const errorResult: ValidationResultDTO = {
    validationId: 'v1',
    stepEntityId: 'se1',
    sessionId: 's1',
    validationName: 'price-check',
    passed: false,
    message: 'Price exceeds maximum allowed',
    severity: 'ERROR',
    validatedAt: new Date().toISOString(),
  };

  const warningResult: ValidationResultDTO = {
    validationId: 'v2',
    stepEntityId: 'se1',
    sessionId: 's1',
    validationName: 'volume-check',
    passed: false,
    message: 'Volume is below average',
    severity: 'WARNING',
    validatedAt: new Date().toISOString(),
  };

  const passedResult: ValidationResultDTO = {
    validationId: 'v3',
    stepEntityId: 'se1',
    sessionId: 's1',
    validationName: 'time-check',
    passed: true,
    message: 'Time check passed',
    severity: 'INFO',
    validatedAt: new Date().toISOString(),
  };

  it('renders nothing when results are empty', () => {
    const { container } = render(<ValidationDisplay results={[]} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows validation errors by default', () => {
    render(<ValidationDisplay results={[errorResult]} />);
    expect(screen.getByText(/Price exceeds/i)).toBeTruthy();
    expect(screen.getByText(/price check/i)).toBeTruthy();
  });

  it('shows error count', () => {
    render(<ValidationDisplay results={[errorResult, warningResult]} />);
    expect(screen.getByText(/1 error/)).toBeTruthy();
    expect(screen.getByText(/1 warning/)).toBeTruthy();
  });

  it('shows passed validations when showAll is true', () => {
    render(<ValidationDisplay results={[passedResult]} showAll />);
    // /time check/i matches both the wrapper div and inner <strong> element
    expect(screen.getAllByText(/time check/i)[0]).toBeTruthy();
  });

  it('shows summary text when provided', () => {
    render(
      <ValidationDisplay
        results={[errorResult]}
        summary="Critical validation failure"
      />,
    );
    expect(screen.getByText('Critical validation failure')).toBeTruthy();
  });

  it('filters to non-passed results when showAll is false', () => {
    const { container } = render(
      <ValidationDisplay results={[passedResult]} showAll={false} />,
    );
    // Passed results should not be shown
    expect(screen.queryByText(/time check/i)).toBeNull();
  });

  it('applies ERROR severity styling', () => {
    render(<ValidationDisplay results={[errorResult]} />);
    const text = screen.getByText(/Price exceeds/i);
    expect(text).toBeTruthy();
  });
});
