import React, { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { SearchEngine } from './SearchEngine';
import type { SearchableItem, SearchQuery, SearchResult, SearchEntity } from './SearchTypes';

interface SavedSearch {
  id: string;
  name: string;
  query: SearchQuery;
  pinned: boolean;
  createdAt: string;
}

interface SearchContextValue {
  engine: SearchEngine;
  query: string;
  results: SearchResult[];
  recentSearches: string[];
  savedSearches: SavedSearch[];
  isSearching: boolean;
  setQuery: (q: string) => void;
  search: (q: SearchQuery) => SearchResult[];
  indexItem: (item: SearchableItem) => void;
  removeItem: (id: string) => void;
  rebuildIndex: (items: SearchableItem[]) => void;
  saveSearch: (name: string, query: SearchQuery) => void;
  removeSavedSearch: (id: string) => void;
  togglePinSavedSearch: (id: string) => void;
  clearRecentSearches: () => void;
  getRecentSearchResults: (limit?: number) => SearchResult[];
}

const SearchContext = createContext<SearchContextValue | null>(null);

const STORAGE_KEY = 'sit_search_state';

interface PersistedState {
  savedSearches: SavedSearch[];
  recentSearches: string[];
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      return {
        savedSearches: Array.isArray(parsed.savedSearches) ? parsed.savedSearches : [],
        recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches : [],
      };
    }
  } catch {
    // ignore
  }
  return { savedSearches: [], recentSearches: [] };
}

function persistState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [engine] = useState(() => new SearchEngine());
  const [query, setQueryState] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() => loadPersistedState().savedSearches);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadPersistedState().recentSearches);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    persistState({ savedSearches, recentSearches });
  }, [savedSearches, recentSearches]);

  const setQuery = useCallback((q: string) => {
    setQueryState(q);
    setIsSearching(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setIsSearching(false);
    }, 300);
  }, []);

  const search = useCallback((q: SearchQuery): SearchResult[] => {
    const r = engine.search(q);
    setResults(r);
    if (q.text.trim()) {
      setRecentSearches((prev) => {
        const next = [q.text.trim(), ...prev.filter((s) => s !== q.text.trim())].slice(0, 20);
        return next;
      });
    }
    return r;
  }, [engine]);

  const indexItem = useCallback((item: SearchableItem) => {
    engine.indexItem(item);
  }, [engine]);

  const removeItem = useCallback((id: string) => {
    engine.removeItem(id);
  }, [engine]);

  const rebuildIndex = useCallback((items: SearchableItem[]) => {
    engine.rebuild(items);
  }, [engine]);

  const saveSearch = useCallback((name: string, q: SearchQuery) => {
    const saved: SavedSearch = {
      id: `ss-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      query: { ...q },
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    setSavedSearches((prev) => [...prev, saved]);
  }, []);

  const removeSavedSearch = useCallback((id: string) => {
    setSavedSearches((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const togglePinSavedSearch = useCallback((id: string) => {
    setSavedSearches((prev) =>
      prev.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s)),
    );
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const getRecentSearchResults = useCallback((limit = 10): SearchResult[] => {
    const allResults: SearchResult[] = [];
    const seen = new Set<string>();
    for (const q of recentSearches) {
      if (seen.size >= limit) break;
      const r = engine.search({ text: q, limit: 3 });
      for (const res of r) {
        if (!seen.has(res.item.id)) {
          seen.add(res.item.id);
          allResults.push(res);
        }
      }
    }
    return allResults.slice(0, limit);
  }, [engine, recentSearches]);

  const value = useMemo<SearchContextValue>(
    () => ({
      engine,
      query,
      results,
      recentSearches,
      savedSearches,
      isSearching,
      setQuery,
      search,
      indexItem,
      removeItem,
      rebuildIndex,
      saveSearch,
      removeSavedSearch,
      togglePinSavedSearch,
      clearRecentSearches,
      getRecentSearchResults,
    }),
    [
      engine, query, results, recentSearches, savedSearches, isSearching,
      setQuery, search, indexItem, removeItem, rebuildIndex,
      saveSearch, removeSavedSearch, togglePinSavedSearch,
      clearRecentSearches, getRecentSearchResults,
    ],
  );

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useSearch(): SearchContextValue {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error('useSearch must be used within a SearchProvider');
  return ctx;
}
