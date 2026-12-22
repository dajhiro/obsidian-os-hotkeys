# Changelog

## 1.0.5

- Hotkeys that are assigned to more than one command are marked in red, with a tooltip naming the other command, the same way Obsidian's own Hotkeys tab marks conflicts.
- Conflicts are worked out per operating system: Ctrl and Command count as the same key on Windows and Linux only where they really are.
- A command that collides with a listed one is added to the table, so both sides of a conflict are visible.
- The table's lines, corners and the copy button now read the same style variables as Obsidian's own settings rows, so they match on every platform. On macOS the copy button had a different corner radius from the buttons next to it.

## 1.0.4

- Copying a whole profile from another operating system moved out of the toolbar into its own section above the table, with a destructive button and a warning.
- The confirmation dialog now says how many commands lose their hotkeys, that the other profile is left alone, and that the change cannot be undone.

## 1.0.3

- The settings table uses the same hotkey chips, icon buttons and search box as Obsidian's own Hotkeys tab, including their hover states and labels.
- Clicking the add button again stops recording a hotkey.

## 1.0.2

- Release files now carry GitHub build attestations, and releases include notes.
- Releases contain only the files Obsidian installs: `main.js`, `manifest.json` and `styles.css`.

## 1.0.1

- The settings tab appears in settings search.
- Requires Obsidian 1.15.1 or later.
- Code follows Obsidian's lint rules. README is in English, with Korean below.

## 1.0.0

- First release: a separate hotkey file per operating system, and a settings table that compares Windows and macOS hotkeys.
