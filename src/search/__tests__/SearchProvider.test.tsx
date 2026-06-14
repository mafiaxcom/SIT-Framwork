import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { SearchProvider, useSearch } from '../SearchProvider';
import type { ReactNode } from 'react';

function wrapper({ children }: { children: ReactNode }) {
  return <SearchProvider>{children}</SearchProvider>;
}

describe('SearchProvider', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides search context', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    expect(result.current.engine).toBeDefined();
    expect(result.current.query).toBe('');
    expect(result.current.results).toEqual([]);
    expect(result.current.recentSearches).toEqual([]);
    expect(result.current.savedSearches).toEqual([]);
    expect(result.current.isSearching).toBe(false);
  });

  it('indexes and searches items', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => {
      result.current.indexItem({
        id: '1', entity: 'sessions', title: 'Trading Session',
        description: 'Q1 review', keywords: ['quarterly'], score: 80,
      });
    });
    act(() => {
      const r = result.current.search({ text: 'Trading' });
      expect(r).toHaveLength(1);
      expect(r[0].item.id).toBe('1');
    });
  });

  it('removes an item', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => {
      result.current.indexItem({
        id: '1', entity: 'sessions', title: 'Test',
        description: '', keywords: [], score: 0,
      });
    });
    act(() => result.current.removeItem('1'));
    act(() => {
      const r = result.current.search({ text: 'Test' });
      expect(r).toHaveLength(0);
    });
  });

  it('rebuilds index', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => {
      result.current.rebuildIndex([
        { id: '1', entity: 'sessions', title: 'A', description: '', keywords: [], score: 0 },
        { id: '2', entity: 'analytics', title: 'B', description: '', keywords: [], score: 0 },
      ]);
    });
    expect(result.current.engine.getIndexedCount()).toBe(2);
  });

  it('saves a search', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => result.current.saveSearch('My Search', { text: 'test query' }));
    expect(result.current.savedSearches).toHaveLength(1);
    expect(result.current.savedSearches[0].name).toBe('My Search');
  });

  it('removes a saved search', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => result.current.saveSearch('S', { text: 'q' }));
    const id = result.current.savedSearches[0].id;
    act(() => result.current.removeSavedSearch(id));
    expect(result.current.savedSearches).toHaveLength(0);
  });

  it('toggles pin on saved search', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => result.current.saveSearch('S', { text: 'q' }));
    const id = result.current.savedSearches[0].id;
    act(() => result.current.togglePinSavedSearch(id));
    expect(result.current.savedSearches[0].pinned).toBe(true);
    act(() => result.current.togglePinSavedSearch(id));
    expect(result.current.savedSearches[0].pinned).toBe(false);
  });

  it('sets query state', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => result.current.setQuery('hello'));
    expect(result.current.query).toBe('hello');
  });

  it('tracks recent searches', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => {
      result.current.indexItem({
        id: '1', entity: 'sessions', title: 'Test',
        description: '', keywords: [], score: 0,
      });
    });
    act(() => result.current.search({ text: 'first' }));
    act(() => result.current.search({ text: 'second' }));
    expect(result.current.recentSearches).toEqual(['second', 'first']);
  });

  it('clears recent searches', () => {
    const { result } = renderHook(() => useSearch(), { wrapper });
    act(() => {
      result.current.indexItem({
        id: '1', entity: 'sessions', title: 'Test',
        description: '', keywords: [], score: 0,
      });
    });
    act(() => result.current.search({ text: 'something' }));
    act(() => result.current.clearRecentSearches());
    expect(result.current.recentSearches).toEqual([]);
  });

  it('throws without provider', () => {
    expect(() => renderHook(() => useSearch())).toThrow('useSearch must be used within a SearchProvider');
  });
});
