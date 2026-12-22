import type { App, EventRef, Vault } from "obsidian";
import type { HotkeyDef, HotkeyMap } from "./format";

/*
 * Obsidian has no public API for reading or changing custom hotkeys, so this plugin
 * uses a few undocumented members. They are described here, in one place, so the rest
 * of the code stays typed and a future Obsidian change only needs fixing in this file.
 */

export interface HotkeyManager {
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

interface InternalApp {
  hotkeyManager: HotkeyManager;
  commands?: { commands?: Record<string, CommandInfo> };
  appMenuBarManager?: { requestRender?: () => void };
}

export interface ConfigVault {
  readConfigJson(name: string): Promise<unknown>;
  writeConfigJson(name: string, data: unknown): Promise<void>;
  /** Fires for every file change on disk, including files in the config folder. */
  on(name: "raw", callback: (path: string) => void): EventRef;
}

export function internals(app: App): InternalApp {
  return app as unknown as InternalApp;
}

export function configVault(vault: Vault): ConfigVault {
  return vault as unknown as ConfigVault;
}
