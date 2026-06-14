import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AutoSaveIndicator } from '../components/persistence/AutoSaveIndicator';

describe('AutoSaveIndicator', () => {
  it('shows "Saving…" when isSaving is true', () => {
    render(
      <AutoSaveIndicator
        lastSavedAt={null}
        isSaving={true}
        saveError={null}
        unsavedChanges={false}
      />,
    );
    expect(screen.getByText('Saving…')).toBeTruthy();
    expect(screen.getByLabelText('Saving changes')).toBeTruthy();
  });

  it('shows "Save failed" when saveError is set', () => {
    render(
      <AutoSaveIndicator
        lastSavedAt={null}
        isSaving={false}
        saveError="Storage full"
        unsavedChanges={false}
      />,
    );
    expect(screen.getByText(/Save failed/)).toBeTruthy();
    expect(screen.getByLabelText(/Save failed/)).toBeTruthy();
  });

  it('shows "Unsaved changes" when unsavedChanges is true', () => {
    render(
      <AutoSaveIndicator
        lastSavedAt="2026-06-13T12:00:00Z"
        isSaving={false}
        saveError={null}
        unsavedChanges={true}
      />,
    );
    expect(screen.getByText('● Unsaved changes')).toBeTruthy();
    expect(screen.getByLabelText('Unsaved changes')).toBeTruthy();
  });

  it('shows saved time when lastSavedAt is set and no unsaved changes', () => {
    render(
      <AutoSaveIndicator
        lastSavedAt="2026-06-13T14:30:00Z"
        isSaving={false}
        saveError={null}
        unsavedChanges={false}
      />,
    );
    expect(screen.getByText(/Saved/)).toBeTruthy();
    expect(screen.getByLabelText(/Saved at/)).toBeTruthy();
  });

  it('shows "No saves yet" when never saved', () => {
    render(
      <AutoSaveIndicator
        lastSavedAt={null}
        isSaving={false}
        saveError={null}
        unsavedChanges={false}
      />,
    );
    expect(screen.getByText('No saves yet')).toBeTruthy();
    expect(screen.getByLabelText('Not yet saved')).toBeTruthy();
  });

  it('renders with role="status"', () => {
    render(
      <AutoSaveIndicator
        lastSavedAt={null}
        isSaving={false}
        saveError={null}
        unsavedChanges={false}
      />,
    );
    expect(screen.getAllByRole('status').length).toBeGreaterThanOrEqual(1);
  });
});
