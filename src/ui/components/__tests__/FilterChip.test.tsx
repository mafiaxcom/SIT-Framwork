import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FilterChip } from '../filtering/FilterChip';

describe('FilterChip', () => {
  it('renders the label', () => {
    render(<FilterChip label="Status: Active" onRemove={() => {}} />);
    expect(screen.getByText('Status: Active')).toBeTruthy();
  });

  it('calls onRemove when remove button clicked', () => {
    const onRemove = vi.fn();
    render(<FilterChip label="Test" onRemove={onRemove} />);
    fireEvent.click(screen.getByLabelText('Remove filter: Test'));
    expect(onRemove).toHaveBeenCalled();
  });

  it('applies custom color', () => {
    const { container } = render(<FilterChip label="Red" onRemove={() => {}} color="#ff0000" />);
    const chip = container.firstChild as HTMLElement;
    expect(chip.style.color).toBe('rgb(255, 0, 0)');
  });

  it('preserves role attribute', () => {
    render(<FilterChip label="Test" onRemove={() => {}} />);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});
