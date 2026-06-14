export interface NavigationEntry {
  view: string;
  sessionId?: string;
  stepId?: string;
  timestamp: string;
  label: string;
}

export class NavigationHistoryService {
  private stack: NavigationEntry[] = [];
  private maxSize: number;
  private index: number = -1;

  constructor(maxSize = 50) {
    this.maxSize = maxSize;
  }

  push(entry: NavigationEntry): void {
    // If we navigated back, truncate forward history
    if (this.index < this.stack.length - 1) {
      this.stack = this.stack.slice(0, this.index + 1);
    }

    this.stack.push({ ...entry, timestamp: new Date().toISOString() });

    if (this.stack.length > this.maxSize) {
      this.stack.shift();
    }
    this.index = this.stack.length - 1;
  }

  canGoBack(): boolean {
    return this.index > 0;
  }

  canGoForward(): boolean {
    return this.index < this.stack.length - 1;
  }

  goBack(): NavigationEntry | null {
    if (!this.canGoBack()) return null;
    this.index--;
    return this.stack[this.index];
  }

  goForward(): NavigationEntry | null {
    if (!this.canGoForward()) return null;
    this.index++;
    return this.stack[this.index];
  }

  current(): NavigationEntry | null {
    return this.index >= 0 && this.index < this.stack.length ? this.stack[this.index] : null;
  }

  getAll(): NavigationEntry[] {
    return [...this.stack];
  }

  getRecent(count = 10): NavigationEntry[] {
    return this.stack.slice(-count).reverse();
  }

  clear(): void {
    this.stack = [];
    this.index = -1;
  }

  get size(): number {
    return this.stack.length;
  }
}
