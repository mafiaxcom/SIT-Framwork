import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act, render } from '@testing-library/react';
import { KeyboardShortcutProvider, useShortcuts } from '../KeyboardShortcutProvider';
import type { ReactNode } from 'react';

function wrapper({ children }: { children: ReactNode }) {
  return <KeyboardShortcutProvider>{children}</KeyboardShortcutProvider>;
}

describe('KeyboardShortcutProvider', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('provides shortcut context', () => {
    const { result } = renderHook(() => useShortcuts(), { wrapper });
    expect(result.current.getShortcuts()).toEqual([]);
    expect(result.current.isAnyModalOpen).toBe(false);
  });

  it('registers a shortcut', () => {
    const { result } = renderHook(() => useShortcuts(), { wrapper });
    act(() => {
      result.current.registerShortcut({
        id: 'test',
        keys: 'Ctrl+K',
        description: 'Test',
        category: 'tools',
        handler: () => {},
      });
    });
    expect(result.current.getShortcuts()).toHaveLength(1);
  });

  it('unregisters a shortcut', () => {
    const { result } = renderHook(() => useShortcuts(), { wrapper });
    let unsub!: () => void;
    act(() => {
      unsub = result.current.registerShortcut({
        id: 'test', keys: 'Ctrl+K', description: 'Test',
        category: 'tools', handler: () => {},
      });
    });
    act(() => unsub());
    expect(result.current.getShortcuts()).toHaveLength(0);
  });

  it('unregisters by id', () => {
    const { result } = renderHook(() => useShortcuts(), { wrapper });
    act(() => {
      result.current.registerShortcut({
        id: 'test', keys: 'Ctrl+K', description: 'Test',
        category: 'tools', handler: () => {},
      });
    });
    act(() => result.current.unregisterShortcut('test'));
    expect(result.current.getShortcuts()).toHaveLength(0);
  });

  it('tracks modal state', () => {
    const { result } = renderHook(() => useShortcuts(), { wrapper });
    expect(result.current.isAnyModalOpen).toBe(false);
    act(() => result.current.setModalOpen('palette', true));
    expect(result.current.isAnyModalOpen).toBe(true);
    act(() => result.current.setModalOpen('palette', false));
    expect(result.current.isAnyModalOpen).toBe(false);
  });

  it('throws without provider', () => {
    expect(() => renderHook(() => useShortcuts())).toThrow('useShortcuts must be used within a KeyboardShortcutProvider');
  });
});
