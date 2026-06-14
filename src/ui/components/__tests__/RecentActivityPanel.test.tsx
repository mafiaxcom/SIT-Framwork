import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RecentActivityPanel } from '../RecentActivityPanel';
import type { ActivityEntry } from '../RecentActivityPanel';

const sampleEntries: ActivityEntry[] = [
  { id: '1', type: 'session_created', label: 'Session Created', description: 'New session', timestamp: new Date().toISOString() },
  { id: '2', type: 'data_exported', label: 'Data Exported', description: 'Export completed', timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: '3', type: 'search_performed', label: 'Search Performed', description: 'Searched for test', timestamp: new Date(Date.now() - 7200000).toISOString() },
];

describe('RecentActivityPanel', () => {
  it('renders entries', () => {
    render(<RecentActivityPanel entries={sampleEntries} />);
    expect(screen.getByText('Session Created')).toBeTruthy();
    expect(screen.getByText('Data Exported')).toBeTruthy();
    expect(screen.getByText('Search Performed')).toBeTruthy();
  });

  it('shows empty state when no entries', () => {
    render(<RecentActivityPanel entries={[]} />);
    expect(screen.getByText('No recent activity')).toBeTruthy();
  });

  it('renders time descriptions', () => {
    render(<RecentActivityPanel entries={sampleEntries} />);
    expect(screen.getByText('Just now')).toBeTruthy();
    expect(screen.getByText('1h ago')).toBeTruthy();
  });

  it('calls onDismiss when dismiss button clicked', () => {
    const onDismiss = vi.fn();
    render(<RecentActivityPanel entries={sampleEntries} onDismiss={onDismiss} />);
    const dismissButtons = screen.getAllByLabelText(/Dismiss/);
    fireEvent.click(dismissButtons[0]);
    expect(onDismiss).toHaveBeenCalledWith('1');
  });

  it('calls onClear when clear button clicked', () => {
    const onClear = vi.fn();
    render(<RecentActivityPanel entries={sampleEntries} onClear={onClear} />);
    fireEvent.click(screen.getByLabelText('Clear all activity'));
    expect(onClear).toHaveBeenCalled();
  });

  it('calls onItemClick when entry clicked', () => {
    const onItemClick = vi.fn();
    render(<RecentActivityPanel entries={sampleEntries} onItemClick={onItemClick} />);
    fireEvent.click(screen.getByText('Session Created'));
    expect(onItemClick).toHaveBeenCalledWith(sampleEntries[0]);
  });

  it('respects maxEntries', () => {
    render(<RecentActivityPanel entries={sampleEntries} maxEntries={2} />);
    expect(screen.getByText('Session Created')).toBeTruthy();
    expect(screen.getByText('Data Exported')).toBeTruthy();
    expect(screen.queryByText('Search Performed')).toBeNull();
  });

  it('has correct aria roles', () => {
    render(<RecentActivityPanel entries={sampleEntries} />);
    expect(screen.getByRole('region')).toBeTruthy();
    expect(screen.getByRole('list')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });
});
