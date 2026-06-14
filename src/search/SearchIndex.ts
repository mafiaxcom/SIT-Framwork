import type { SearchableItem, SearchIndexEntry } from './SearchTypes';

export class SearchIndex {
  private entries: Map<string, SearchIndexEntry> = new Map();
  private items: Map<string, SearchableItem> = new Map();
  private dirty = false;

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s\-_]/g, '')
      .split(/\s+/)
      .filter((t) => t.length > 0);
  }

  private getNgrams(term: string): string[] {
    const ngrams: string[] = [];
    for (let i = 1; i <= term.length; i++) {
      ngrams.push(term.slice(0, i));
    }
    return ngrams;
  }

  add(item: SearchableItem): void {
    const textFields = [item.title, item.description, ...item.keywords].filter(Boolean);
    const tokens = new Set<string>();
    for (const field of textFields) {
      for (const token of this.tokenize(field)) {
        tokens.add(token);
        for (const ngram of this.getNgrams(token)) {
          tokens.add(ngram);
        }
      }
    }

    for (const term of tokens) {
      let entry = this.entries.get(term);
      if (!entry) {
        entry = { term, items: new Map() };
        this.entries.set(term, entry);
      }
      entry.items.set(item.id, (entry.items.get(item.id) ?? 0) + 1);
    }
    this.items.set(item.id, item);
    this.dirty = true;
  }

  remove(id: string): void {
    const item = this.items.get(id);
    if (!item) return;

    const textFields = [item.title, item.description, ...item.keywords].filter(Boolean);
    const tokens = new Set<string>();
    for (const field of textFields) {
      for (const token of this.tokenize(field)) {
        tokens.add(token);
        for (const ngram of this.getNgrams(token)) {
          tokens.add(ngram);
        }
      }
    }

    for (const term of tokens) {
      const entry = this.entries.get(term);
      if (entry) {
        entry.items.delete(id);
        if (entry.items.size === 0) {
          this.entries.delete(term);
        }
      }
    }
    this.items.delete(id);
    this.dirty = true;
  }

  clear(): void {
    this.entries.clear();
    this.items.clear();
    this.dirty = true;
  }

  lookup(term: string): Map<string, number> | null {
    const result = this.entries.get(term.toLowerCase());
    return result ? new Map(result.items) : null;
  }

  getItem(id: string): SearchableItem | undefined {
    return this.items.get(id);
  }

  getAllItems(): SearchableItem[] {
    return Array.from(this.items.values());
  }

  get size(): number {
    return this.items.size;
  }

  get isDirty(): boolean {
    return this.dirty;
  }

  markClean(): void {
    this.dirty = false;
  }

  rebuild(items: SearchableItem[]): void {
    this.clear();
    for (const item of items) {
      this.add(item);
    }
    this.dirty = false;
  }
}
