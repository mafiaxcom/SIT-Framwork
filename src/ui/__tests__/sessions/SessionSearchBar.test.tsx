import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionSearchBar } from '../../components/sessions/SessionSearchBar';

describe('SessionSearchBar', () => {
  it('renders with default placeholder', () => {
    render(<SessionSearchBar value="" onChange={() => {}} />);
    const input = screen.getByLabelText('Search sessions');
    expect(input).toBeTruthy();
    expect(input.getAttribute('placeholder')).toContain('instrument');
  });

  it('renders with custom placeholder', () => {
    render(<SessionSearchBar value="" onChange={() => {}} placeholder="Custom search" />);
    const input = screen.getByLabelText('Search sessions');
    expect(input.getAttribute('placeholder')).toBe('Custom search');
  });

  it('displays the current value', () => {
    render(<SessionSearchBar value="EUR/USD" onChange={() => {}} />);
    const input = screen.getByLabelText('Search sessions') as HTMLInputElement;
    expect(input.value).toBe('EUR/USD');
  });

  it('calls onChange when text is typed', () => {
    const handleChange = vi.fn();
    render(<SessionSearchBar value="" onChange={handleChange} />);
    const input = screen.getByLabelText('Search sessions');
    fireEvent.change(input, { target: { value: 'BTC' } });
    expect(handleChange).toHaveBeenCalledWith('BTC');
  });
});
