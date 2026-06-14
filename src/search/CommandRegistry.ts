export type CommandCategory = 'navigation' | 'actions' | 'views' | 'tools' | 'search';

export interface Command {
  id: string;
  title: string;
  description: string;
  category: CommandCategory;
  keywords: string[];
  hotkey?: string;
  isEnabled?: () => boolean;
  action: () => void;
}

export class CommandRegistry {
  private commands: Map<string, Command> = new Map();

  register(command: Command): void {
    if (this.commands.has(command.id)) {
      console.warn(`Command '${command.id}' is already registered. Overwriting.`);
    }
    this.commands.set(command.id, command);
  }

  registerMany(commands: Command[]): void {
    for (const cmd of commands) {
      this.register(cmd);
    }
  }

  unregister(id: string): void {
    this.commands.delete(id);
  }

  get(id: string): Command | undefined {
    return this.commands.get(id);
  }

  getAll(): Command[] {
    return Array.from(this.commands.values());
  }

  getByCategory(category: CommandCategory): Command[] {
    return this.getAll().filter((c) => c.category === category);
  }

  search(query: string): Command[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.getAll();

    return this.getAll()
      .filter((cmd) => {
        if (cmd.title.toLowerCase().includes(q)) return true;
        if (cmd.description.toLowerCase().includes(q)) return true;
        if (cmd.category.toLowerCase().includes(q)) return true;
        if (cmd.keywords.some((kw) => kw.toLowerCase().includes(q))) return true;
        if (cmd.hotkey && cmd.hotkey.toLowerCase().includes(q)) return true;
        return false;
      })
      .sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        const aExact = aTitle === q ? 2 : aTitle.startsWith(q) ? 1 : 0;
        const bExact = bTitle === q ? 2 : bTitle.startsWith(q) ? 1 : 0;
        return bExact - aExact;
      });
  }

  getEnabled(): Command[] {
    return this.getAll().filter((cmd) => !cmd.isEnabled || cmd.isEnabled());
  }

  getByHotkey(hotkey: string): Command | undefined {
    return this.getAll().find((cmd) => cmd.hotkey === hotkey && (!cmd.isEnabled || cmd.isEnabled()));
  }

  clear(): void {
    this.commands.clear();
  }

  get count(): number {
    return this.commands.size;
  }
}

let _defaultRegistry: CommandRegistry | null = null;

export function getCommandRegistry(): CommandRegistry {
  if (!_defaultRegistry) {
    _defaultRegistry = new CommandRegistry();
  }
  return _defaultRegistry;
}

export function resetCommandRegistry(): void {
  _defaultRegistry = null;
}
