import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FilterPanel } from '../filtering/FilterPanel';
import type { FilterDefinition, FilterValue } from '../filtering/FilterPanel';

const mockFilters: FilterDefinition[] = [
  { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Active', value: 'active' }, { label: 'Inactive', value: 'inactive' }] },
  { id: 'search', label: 'Search', type: 'text' },
  { id: 'score', label: 'Score', type: 'range' },
  { id: 'date', label: 'Date', type: 'date-range' },
  { id: 'verified', label: 'Verified Only', type: 'boolean' },
];

describe('FilterPanel', () => {
  it('renders all filters', () => {
    render(<FilterPanel filters={mockFilters} values={[]} onChange={() => {}} onClear={() => {}} />);
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getByText('Search')).toBeTruthy();
    expect(screen.getByText('Score')).toBeTruthy();
    expect(screen.getByText('Date')).toBeTruthy();
    expect(screen.getAllByText('Verified Only').length).toBeGreaterThanOrEqual(1);
  });

  it('updates text filter', () => {
    const onChange = vi.fn();
    render(<FilterPanel filters={[mockFilters[1]]} values={[]} onChange={onChange} onClear={() => {}} />);
    const input = screen.getByLabelText('Search') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'test' } });
    expect(onChange).toHaveBeenCalledWith([{ filterId: 'search', value: 'test' }]);
  });

  it('updates select filter', () => {
    const onChange = vi.fn();
    render(<FilterPanel filters={[mockFilters[0]]} values={[]} onChange={onChange} onClear={() => {}} />);
    const select = screen.getByLabelText('Status') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'active' } });
    expect(onChange).toHaveBeenCalledWith([{ filterId: 'status', value: 'active' }]);
  });

  it('shows active filter count', () => {
    const values: FilterValue[] = [
      { filterId: 'status', value: 'active' },
      { filterId: 'search', value: 'test' },
    ];
    render(<FilterPanel filters={mockFilters} values={values} onChange={() => {}} onClear={() => {}} />);
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('calls onClear', () => {
    const onClear = vi.fn();
    const values: FilterValue[] = [{ filterId: 'status', value: 'active' }];
    render(<FilterPanel filters={mockFilters} values={values} onChange={() => {}} onClear={onClear} />);
    fireEvent.click(screen.getByLabelText('Clear all filters'));
    expect(onClear).toHaveBeenCalled();
  });

  it('calls onApply', () => {
    const onApply = vi.fn();
    render(<FilterPanel filters={mockFilters} values={[]} onChange={() => {}} onClear={() => {}} onApply={onApply} />);
    fireEvent.click(screen.getByLabelText('Apply filters'));
    expect(onApply).toHaveBeenCalled();
  });

  it('updates range min', () => {
    const onChange = vi.fn();
    render(<FilterPanel filters={[mockFilters[2]]} values={[]} onChange={onChange} onClear={() => {}} />);
    const minInput = screen.getByLabelText('Score minimum') as HTMLInputElement;
    fireEvent.change(minInput, { target: { value: '50' } });
    expect(onChange).toHaveBeenCalledWith([{ filterId: 'score', value: { min: 50 } }]);
  });

  it('updates checkbox filter', () => {
    const onChange = vi.fn();
    render(<FilterPanel filters={[mockFilters[4]]} values={[]} onChange={onChange} onClear={() => {}} />);
    const checkbox = screen.getByLabelText('Verified Only') as HTMLInputElement;
    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith([{ filterId: 'verified', value: true }]);
  });
});
