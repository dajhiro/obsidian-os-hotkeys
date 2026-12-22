import { Platform, Plugin, debounce } from "obsidian";
import { around } from "monkey-around";
import { cloneHotkeys, type HotkeyDef, type HotkeyMap, type OsId } from "./format";
import { OsHotkeysSettingTab } from "./settings";

const ALL_OS: OsId[] = ["win", "mac", "linux"];

/** Obsidian's own hotkey file, shared by every OS. It is the seed for a new profile and is never written by this plugin. */
const SHARED_NAME = "hotkeys";

export function profileName(os: OsId): string {
  return `${SHARED_NAME}-${os}`;
}

function detectOs(): OsId {
  // isMacOS is also true on iPhone and iPad, which use Command-based hotkeys.
  if (Platform.isMacOS) return "mac";
  if (Platform.isWin) return "win";
  return "linux";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** The parts of Obsidian's internal hotkey manager this plugin relies on. */
interface HotkeyManager {
  customKeys: HotkeyMap;
  load(): Promise<void>;
  save(): Promise<void>;
  getHotkeys(id: string): HotkeyDef[] | undefined;
  getDefaultHotkeys(id: string): HotkeyDef[] | undefined;
  setHotkeys(id: string, hotkeys: HotkeyDef[]): void;
  removeHotkeys(id: string): void;
}

export interface CommandInfo {
  id: string;
  name: string;
}

export interface ProfileView {
  keys: HotkeyMap;
  /** "own": the OS has its own profile file. "shared": none yet, so the shared hotkeys.json is shown. */
  source: "own" | "shared";
}

export default class OsHotkeysPlugin extends Plugin {
  os: OsId = "win";
  private unpatch: (() => void) | null = null;
  private listeners = new Set<() => void>();

  private reloadActive = debounce(() => void this.applyProfile().then(() => this.notify()), 50, true);

  async onload(): Promise<void> {
    this.os = detectOs();
    this.patchConfigAccess();
    this.addSettingTab(new OsHotkeysSettingTab(this.app, this));
    // "raw" fires for every file change, including the config folder (Obsidian watches hotkeys.json the same way).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.registerEvent((this.app.vault as any).on("raw", (path: string) => this.onRawChange(path)));
    // Hotkeys were already read from the shared file during startup; switch to this OS's profile now.
    await this.applyProfile();
  }

  onunload(): void {
    this.unpatch?.();
    this.unpatch = null;
    // Hand control back to the shared hotkeys.json.
    void this.applyProfile();
  }

  /** Makes Obsidian re-read its hotkeys (through the redirect while the plugin is on). */
  private async applyProfile(): Promise<void> {
    try {
      await this.hotkeyManager.load();
      // The native menu bar (macOS) carries its own copy of the shortcuts.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.app as any).appMenuBarManager?.requestRender?.();
    } catch (error) {
      console.error("OS Hotkeys: could not load hotkeys", error);
    }
  }

  private get hotkeyManager(): HotkeyManager {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (this.app as any).hotkeyManager as HotkeyManager;
  }

  /**
   * Obsidian reads and writes custom hotkeys through vault.readConfigJson("hotkeys") /
   * writeConfigJson("hotkeys"). Redirecting just that name makes Obsidian itself use
   * hotkeys-<os>.json, so the built-in Hotkeys settings keep working and nothing is swapped on disk.
   */
  private patchConfigAccess(): void {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const plugin = this;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.unpatch = around(this.app.vault as any, {
      readConfigJson(next: (name: string) => Promise<unknown>) {
        return async function (this: unknown, name: string): Promise<unknown> {
          if (name !== SHARED_NAME) return next.call(this, name);
          await plugin.ensureProfile();
          const data = await next.call(this, profileName(plugin.os));
          // On null the hotkey manager keeps what it has, which is right for a file that is
          // unreadable or half-written: never replace working hotkeys with nothing.
          return isRecord(data) ? data : null;
        };
      },
      writeConfigJson(next: (name: string, data: unknown) => Promise<void>) {
        return function (this: unknown, name: string, data: unknown): Promise<void> {
          return next.call(this, name === SHARED_NAME ? profileName(plugin.os) : name, data);
        };
      },
    });
  }

  private configPath(name: string): string {
    return `${this.app.vault.configDir}/${name}.json`;
  }

  private async readJsonFile(path: string): Promise<HotkeyMap | null> {
    const { adapter } = this.app.vault;
    try {
      if (!(await adapter.exists(path))) return null;
      const data: unknown = JSON.parse(await adapter.read(path));
      return isRecord(data) ? (data as HotkeyMap) : null;
    } catch (error) {
      console.error(`OS Hotkeys: could not read ${path}`, error);
      return null;
    }
  }

  /** A new OS starts as a copy of the shared hotkeys.json. Each device only ever writes its own OS's file. */
  private async ensureProfile(): Promise<void> {
    const { adapter } = this.app.vault;
    const path = this.configPath(profileName(this.os));
    try {
      if (await adapter.exists(path)) return;
      const shared = (await this.readJsonFile(this.configPath(SHARED_NAME))) ?? {};
      await adapter.write(path, JSON.stringify(shared, null, 2));
    } catch (error) {
      console.error(`OS Hotkeys: could not create ${path}`, error);
    }
  }

  private onRawChange(path: string): void {
    const prefix = `${this.app.vault.configDir}/`;
    if (!path.startsWith(prefix)) return;
    const file = path.slice(prefix.length);
    if (file === `${profileName(this.os)}.json`) {
      // This OS's profile changed on disk (sync or another window): apply it right away.
      this.reloadActive();
    } else if (file === `${SHARED_NAME}.json` || ALL_OS.some((os) => file === `${profileName(os)}.json`)) {
      this.notify();
    }
  }

  /** Subscribe to "profiles changed on disk". Returns the unsubscribe function. */
  onProfilesChanged(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }

  async readProfile(os: OsId): Promise<ProfileView> {
    if (os === this.os) return { keys: { ...this.hotkeyManager.customKeys }, source: "own" };
    const own = await this.readJsonFile(this.configPath(profileName(os)));
    if (own) return { keys: own, source: "own" };
    const shared = await this.readJsonFile(this.configPath(SHARED_NAME));
    return { keys: shared ?? {}, source: "shared" };
  }

  customHotkeys(id: string): HotkeyDef[] | undefined {
    return this.hotkeyManager.getHotkeys(id);
  }

  defaultHotkeys(id: string): HotkeyDef[] {
    return this.hotkeyManager.getDefaultHotkeys(id) ?? [];
  }

  /** Sets this OS's hotkeys for a command. An empty list means "no hotkey, not even the default". */
  async setHotkeys(id: string, hotkeys: HotkeyDef[]): Promise<void> {
    this.hotkeyManager.setHotkeys(id, cloneHotkeys(hotkeys));
    await this.hotkeyManager.save();
  }

  /** Drops this OS's customization so the command falls back to its default hotkey. */
  async resetHotkeys(id: string): Promise<void> {
    this.hotkeyManager.removeHotkeys(id);
    await this.hotkeyManager.save();
  }

  /** Replaces this OS's whole profile. */
  async replaceProfile(keys: HotkeyMap): Promise<void> {
    const manager = this.hotkeyManager;
    for (const id of Object.keys(manager.customKeys)) manager.removeHotkeys(id);
    for (const [id, hotkeys] of Object.entries(keys)) {
      if (Array.isArray(hotkeys)) manager.setHotkeys(id, cloneHotkeys(hotkeys));
    }
    await manager.save();
  }

  listCommands(): CommandInfo[] {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const commands = (this.app as any).commands?.commands as Record<string, CommandInfo> | undefined;
    return commands ? Object.values(commands) : [];
  }

  findCommand(id: string): CommandInfo | undefined {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (this.app as any).commands?.commands?.[id] as CommandInfo | undefined;
  }
}
