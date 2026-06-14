import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionFilterPanel } from '../../components/sessions/SessionFilterPanel';

describe('SessionFilterPanel', () => {
  it('renders all filter options', () => {
    render(<SessionFilterPanel activeFilters={[]} onFilterChange={() => {}} />);
    expect(screen.getByText('Active')).toBeTruthy();
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('Abandoned')).toBeTruthy();
  });

  it('shows active state for selected filters', () => {
    render(<SessionFilterPanel activeFilters={['IN_PROGRESS']} onFilterChange={() => {}} />);
    const activeBtn = screen.getByText('Active');
    expect(activeBtn.style.fontWeight).toBe('600');
  });

  it('shows default weight for unselected filters', () => {
    render(<SessionFilterPanel activeFilters={[]} onFilterChange={() => {}} />);
    const activeBtn = screen.getByText('Active');
    expect(activeBtn.style.fontWeight).toBe('400');
  });

  it('calls onFilterChange when a filter is toggled on', () => {
    const handleChange = vi.fn();
    render(<SessionFilterPanel activeFilters={[]} onFilterChange={handleChange} />);
    fireEvent.click(screen.getByText('Completed'));
    expect(handleChange).toHaveBeenCalledWith(['COMPLETED']);
  });

  it('calls onFilterChange when a filter is toggled off', () => {
    const handleChange = vi.fn();
    render(<SessionFilterPanel activeFilters={['IN_PROGRESS', 'COMPLETED']} onFilterChange={handleChange} />);
    fireEvent.click(screen.getByText('Completed'));
    expect(handleChange).toHaveBeenCalledWith(['IN_PROGRESS']);
  });

  it('shows clear-all button when filters are active', () => {
    render(<SessionFilterPanel activeFilters={['ABANDONED']} onFilterChange={() => {}} />);
    expect(screen.getByText('Clear all')).toBeTruthy();
  });

  it('hides clear-all button when no filters are active', () => {
    render(<SessionFilterPanel activeFilters={[]} onFilterChange={() => {}} />);
    expect(screen.queryByText('Clear all')).toBeNull();
  });

  it('clears all filters when clear-all is clicked', () => {
    const handleChange = vi.fn();
    render(<SessionFilterPanel activeFilters={['IN_PROGRESS', 'ABANDONED']} onFilterChange={handleChange} />);
    fireEvent.click(screen.getByText('Clear all'));
    expect(handleChange).toHaveBeenCalledWith([]);
  });
});
