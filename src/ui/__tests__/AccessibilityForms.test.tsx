import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormTextField, FormNumberField, FormSelectField, FormCheckbox } from '../components/steps/StepFormBase';

describe('Accessibility — Forms', () => {
  describe('FormTextField', () => {
    it('has label associated with input via htmlFor', () => {
      render(<FormTextField label="Instrument" value="" onChange={() => {}} />);
      const input = screen.getByLabelText(/Instrument/);
      expect(input).toBeTruthy();
      expect(input.tagName).toBe('INPUT');
    });

    it('has data-testid on input', () => {
      render(<FormTextField label="Instrument" value="" onChange={() => {}} />);
      const input = screen.getByTestId('instrument-input');
      expect(input).toBeTruthy();
    });

    it('shows required indicator', () => {
      render(<FormTextField label="Instrument" value="" onChange={() => {}} required />);
      expect(screen.getByText('*')).toBeTruthy();
    });

    it('has aria-invalid when error exists', () => {
      render(<FormTextField label="Name" value="" onChange={() => {}} error="Name is required" />);
      const input = screen.getByLabelText(/Name/);
      expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('does not have aria-invalid when no error', () => {
      render(<FormTextField label="Name" value="" onChange={() => {}} />);
      const input = screen.getByLabelText(/Name/);
      expect(input.getAttribute('aria-invalid')).toBeFalsy();
    });

    it('has aria-describedby linking to error message', () => {
      render(<FormTextField label="Name" value="" onChange={() => {}} error="Name is required" />);
      const input = screen.getByLabelText(/Name/);
      const describedby = input.getAttribute('aria-describedby');
      expect(describedby).toBeTruthy();
      const errorEl = document.getElementById(describedby!);
      expect(errorEl?.textContent).toContain('Name is required');
    });

    it('error message has role="alert"', () => {
      render(<FormTextField label="Name" value="" onChange={() => {}} error="Name is required" />);
      const alert = screen.getByRole('alert');
      expect(alert.textContent).toContain('Name is required');
    });
  });

  describe('FormNumberField', () => {
    it('has label associated with input via htmlFor', () => {
      render(<FormNumberField label="Entry Price" value={null} onChange={() => {}} />);
      const input = screen.getByLabelText(/Entry Price/);
      expect(input).toBeTruthy();
    });

    it('has data-testid on input', () => {
      render(<FormNumberField label="Entry Price" value={null} onChange={() => {}} />);
      const input = screen.getByTestId('entry-price-input');
      expect(input).toBeTruthy();
    });

    it('has aria-invalid when error exists', () => {
      render(<FormNumberField label="Price" value={null} onChange={() => {}} error="Invalid price" />);
      const input = screen.getByLabelText(/Price/);
      expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('error message has role="alert"', () => {
      render(<FormNumberField label="Price" value={null} onChange={() => {}} error="Invalid price" />);
      const alert = screen.getByRole('alert');
      expect(alert.textContent).toContain('Invalid price');
    });
  });

  describe('FormSelectField', () => {
    const options = [
      { value: 'BULLISH', label: 'Bullish' },
      { value: 'BEARISH', label: 'Bearish' },
    ];

    it('has label associated with select via htmlFor', () => {
      render(<FormSelectField label="Direction" value="" options={options} onChange={() => {}} />);
      const select = screen.getByLabelText(/Direction/);
      expect(select).toBeTruthy();
      expect(select.tagName).toBe('SELECT');
    });

    it('has data-testid on select', () => {
      render(<FormSelectField label="Direction" value="" options={options} onChange={() => {}} />);
      const select = screen.getByTestId('direction-input');
      expect(select).toBeTruthy();
    });

    it('has aria-invalid when error exists', () => {
      render(<FormSelectField label="Direction" value="" options={options} onChange={() => {}} error="Required" />);
      const select = screen.getByLabelText(/Direction/);
      expect(select.getAttribute('aria-invalid')).toBe('true');
    });

    it('has aria-readonly when readOnly', () => {
      render(<FormSelectField label="Direction" value="" options={options} onChange={() => {}} readOnly />);
      const select = screen.getByLabelText(/Direction/);
      expect(select.getAttribute('aria-readonly')).toBe('true');
    });

    it('error message has role="alert"', () => {
      render(<FormSelectField label="Direction" value="" options={options} onChange={() => {}} error="Required" />);
      const alert = screen.getByRole('alert');
      expect(alert.textContent).toContain('Required');
    });
  });

  describe('FormCheckbox', () => {
    it('has label associated with checkbox via htmlFor', () => {
      render(<FormCheckbox label="Confirm" checked={false} onChange={() => {}} />);
      const checkbox = screen.getByLabelText('Confirm');
      expect(checkbox).toBeTruthy();
      expect(checkbox.getAttribute('type')).toBe('checkbox');
    });
  });
});
