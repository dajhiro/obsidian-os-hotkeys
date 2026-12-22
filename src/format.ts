export type OsId = "win" | "mac" | "linux";

export interface HotkeyDef {
  modifiers: string[];
  key: string;
  code?: string;
}

export type HotkeyMap = Record<string, HotkeyDef[]>;

export const OS_LABEL: Record<OsId, string> = {
  win: "Windows",
  mac: "macOS",
  linux: "Linux",
};

const MODIFIER_ORDER = ["Mod", "Ctrl", "Meta", "Alt", "Shift"];

// The same stored modifier reads differently per OS: "Mod" is Command on macOS and Ctrl elsewhere.
const MODIFIER_LABEL: Record<OsId, Record<string, string>> = {
  mac: { Mod: "⌘", Ctrl: "⌃", Meta: "⌘", Alt: "⌥", Shift: "⇧" },
  win: { Mod: "Ctrl", Ctrl: "Ctrl", Meta: "Win", Alt: "Alt", Shift: "Shift" },
  linux: { Mod: "Ctrl", Ctrl: "Ctrl", Meta: "Super", Alt: "Alt", Shift: "Shift" },
};

const MODIFIER_SPOKEN: Record<OsId, Record<string, string>> = {
  mac: { Mod: "Command", Ctrl: "Control", Meta: "Command", Alt: "Option", Shift: "Shift" },
  win: MODIFIER_LABEL.win,
  linux: MODIFIER_LABEL.linux,
};

const KEY_LABEL: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  " ": "Space",
};

/** The key Obsidian matches on: a physical `code` wins over `key` ("KeyN" → "N"). */
export function effectiveKey(hotkey: HotkeyDef): string {
  const { code } = hotkey;
  if (code) return code.startsWith("Key") && code.length === 4 ? code.charAt(3) : code;
  return hotkey.key || "";
}

function keyLabel(key: string): string {
  if (Object.prototype.hasOwnProperty.call(KEY_LABEL, key)) return KEY_LABEL[key];
  const spaced = key.replace(/([A-Z])/g, " $1").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function parts(os: OsId, hotkey: HotkeyDef, table: Record<OsId, Record<string, string>>): string[] {
  const out: string[] = [];
  for (const mod of MODIFIER_ORDER) {
    if (!hotkey.modifiers?.includes(mod)) continue;
    const label = table[os][mod];
    if (!out.includes(label)) out.push(label);
  }
  out.push(keyLabel(effectiveKey(hotkey)));
  return out;
}

/** Key caps to draw for a hotkey as it would appear on the given OS. */
export function hotkeyParts(os: OsId, hotkey: HotkeyDef): string[] {
  return parts(os, hotkey, MODIFIER_LABEL);
}

/** Spoken form, e.g. "Command + Shift + N", for tooltips and screen readers. */
export function hotkeySpoken(os: OsId, hotkey: HotkeyDef): string {
  return parts(os, hotkey, MODIFIER_SPOKEN).join(" + ");
}

/** Two hotkeys are the same binding when modifiers and key match, whatever the order or case. */
export function hotkeyId(hotkey: HotkeyDef): string {
  const mods = [...new Set(hotkey.modifiers ?? [])].sort().join(",");
  return `${mods}|${effectiveKey(hotkey).toLowerCase()}`;
}

/**
 * Identity of the physical shortcut on one OS. "Mod" is Command on macOS and Ctrl elsewhere,
 * so "Mod+N" and "Ctrl+N" are the same shortcut on Windows but different ones on macOS.
 */
export function pressedId(os: OsId, hotkey: HotkeyDef): string {
  const primary = os === "mac" ? "Meta" : "Ctrl";
  const mods = [...new Set((hotkey.modifiers ?? []).map((m) => (m === "Mod" ? primary : m)))].sort().join(",");
  return `${mods}|${effectiveKey(hotkey).toLowerCase()}`;
}

/**
 * Turns Obsidian's compiled modifier string for a key event ("Ctrl,Shift") back into
 * stored modifiers. The platform's primary modifier becomes "Mod", as Obsidian itself stores it.
 */
export function decompileModifiers(compiled: string | null, isMac: boolean): string[] {
  const mods = (compiled ?? "")
    .split(",")
    .filter(Boolean)
    .map((m) => ((isMac && m === "Meta") || (!isMac && m === "Ctrl") ? "Mod" : m));
  return MODIFIER_ORDER.filter((m) => mods.includes(m));
}

/** Same rule as Obsidian's own hotkey recorder: bare keys (except F-keys) and Shift+letter are not hotkeys. */
export function isBindable(modifiers: string[], key: string): boolean {
  if (modifiers.length === 0 && !/^F[0-9]+$/i.test(key)) return false;
  if (modifiers.length === 1 && modifiers[0] === "Shift" && /^[a-zA-Z]$/.test(key)) return false;
  return true;
}

export function cloneHotkeys(hotkeys: HotkeyDef[]): HotkeyDef[] {
  return hotkeys.map((h) => ({ ...h, modifiers: [...(h.modifiers ?? [])] }));
}
