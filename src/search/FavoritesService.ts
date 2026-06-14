import type { SearchEntity } from './SearchTypes';

export interface FavoriteItem {
  id: string;
  entity: SearchEntity;
  label: string;
  pinnedAt: string;
}

const STORAGE_KEY = 'sit_favorites';

function load(): FavoriteItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FavoriteItem[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function persist(items: FavoriteItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

let _instance: FavoritesService | null = null;

export class FavoritesService {
  private items: FavoriteItem[];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.items = load();
  }

  static getInstance(): FavoritesService {
    if (!_instance) {
      _instance = new FavoritesService();
    }
    return _instance;
  }

  add(id: string, entity: SearchEntity, label: string): void {
    if (this.items.some((f) => f.id === id)) return;
    this.items.push({ id, entity, label, pinnedAt: new Date().toISOString() });
    persist(this.items);
    this.notify();
  }

  remove(id: string): void {
    this.items = this.items.filter((f) => f.id !== id);
    persist(this.items);
    this.notify();
  }

  toggle(id: string, entity: SearchEntity, label: string): boolean {
    const exists = this.items.find((f) => f.id === id);
    if (exists) {
      this.remove(id);
      return false;
    }
    this.add(id, entity, label);
    return true;
  }

  isFavorite(id: string): boolean {
    return this.items.some((f) => f.id === id);
  }

  getAll(): FavoriteItem[] {
    return [...this.items];
  }

  getByEntity(entity: SearchEntity): FavoriteItem[] {
    return this.items.filter((f) => f.entity === entity);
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
