import type { SearchQuery } from './SearchTypes';

export interface SavedSearchEntry {
  id: string;
  name: string;
  query: SearchQuery;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'sit_saved_searches';

function load(): SavedSearchEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedSearchEntry[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function persist(items: SavedSearchEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

let _instance: SavedSearchesService | null = null;

export class SavedSearchesService {
  private items: SavedSearchEntry[];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.items = load();
  }

  static getInstance(): SavedSearchesService {
    if (!_instance) {
      _instance = new SavedSearchesService();
    }
    return _instance;
  }

  save(name: string, query: SearchQuery): SavedSearchEntry {
    const entry: SavedSearchEntry = {
      id: `ss-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      query: { ...query },
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.items.push(entry);
    persist(this.items);
    this.notify();
    return entry;
  }

  update(id: string, updates: Partial<Pick<SavedSearchEntry, 'name' | 'query' | 'pinned'>>): void {
    const idx = this.items.findIndex((s) => s.id === id);
    if (idx >= 0) {
      this.items[idx] = { ...this.items[idx], ...updates, updatedAt: new Date().toISOString() };
      persist(this.items);
      this.notify();
    }
  }

  remove(id: string): void {
    this.items = this.items.filter((s) => s.id !== id);
    persist(this.items);
    this.notify();
  }

  get(id: string): SavedSearchEntry | undefined {
    return this.items.find((s) => s.id === id);
  }

  getAll(): SavedSearchEntry[] {
    return [...this.items];
  }

  getPinned(): SavedSearchEntry[] {
    return this.items.filter((s) => s.pinned);
  }

  clear(): void {
    this.items = [];
    persist(this.items);
    this.notify();
  }

  onUpdate(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try { listener(); } catch { /* ignore */ }
    }
  }

  get count(): number {
    return this.items.length;
  }
}
