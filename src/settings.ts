import {
  type App,
  FuzzySuggestModal,
  Menu,
  Modal,
  Notice,
  PluginSettingTab,
  Scope,
  SearchComponent,
  Setting,
  type SettingDefinitionItem,
  debounce,
  setIcon,
  setTooltip,
} from "obsidian";
import {
  OS_LABEL,
  decompileModifiers,
  hotkeyId,
  hotkeyParts,
  isBindable,
  pressedId,
  type HotkeyDef,
  type OsId,
} from "./format";
import { t } from "./i18n";
import type OsHotkeysPlugin from "./main";
import type { CommandInfo } from "./internals";
import { profileName, type ProfileView } from "./main";

const has = (map: object, key: string): boolean => Object.prototype.hasOwnProperty.call(map, key);

function sameHotkeys(a: HotkeyDef[], b: HotkeyDef[]): boolean {
  return a.length === b.length && a.every((h, i) => hotkeyId(h) === hotkeyId(b[i]));
}

export class OsHotkeysSettingTab extends PluginSettingTab {
  private filter = "";
  private capturingId: string | null = null;
  private captureScope: Scope | null = null;
  /** Rows kept visible for this visit even though they have no stored customization (yet, or any more). */
  private pinned = new Set<string>();
  private tableEl: HTMLElement | null = null;
  private search: SearchComponent | null = null;
  private renderSeq = 0;
  private unsubscribe: (() => void) | null = null;

  private requestRender = debounce(() => void this.renderTable(), 80, true);

  constructor(
    app: App,
    private plugin: OsHotkeysPlugin,
  ) {
    super(app, plugin);
  }

  /** Windows and macOS are always shown; Linux joins only when this device runs it. */
  private columns(): OsId[] {
    return this.plugin.os === "linux" ? ["win", "mac", "linux"] : ["win", "mac"];
  }

  /**
   * The whole tab is one custom-rendered setting, so it shows up in settings search
   * and Obsidian decides when to build and tear it down.
   */
  getSettingDefinitions(): SettingDefinitionItem[] {
    const { plugin } = this;
    const target = OS_LABEL[plugin.os];
    return [
      // Replacing a whole profile is rare and cannot be undone, so it sits in its own
      // section, away from the everyday controls, with a destructive button. The row's
      // own name says what it is, so the section has no heading.
      {
        type: "group",
        id: "copy-all",
        items: this.columns()
          .filter((other) => other !== plugin.os)
          .map((other) => ({
            name: t("copyAllFrom", { os: OS_LABEL[other] }),
            desc: t("copyAllWarning", { target }),
            aliases: ["copy", "import", "복사", "가져오기"],
            render: (setting: Setting) => {
              setting.addButton((button) =>
                button
                  .setButtonText(t("copyAllButton"))
                  .setDestructive()
                  .onClick(() => void this.confirmCopyAll(other)),
              );
            },
          })),
      },
      {
        type: "group",
        items: [
          {
            name: t("heading"),
            desc: t("intro", { os: target, file: `${profileName(plugin.os)}.json` }),
            aliases: ["hotkey", "shortcut", "Windows", "macOS", "Linux", "단축키"],
            render: (setting: Setting) => this.renderInto(setting),
          },
        ],
      },
    ];
  }

  private renderInto(setting: Setting): () => void {
    const { plugin } = this;
    setting.settingEl.addClass("os-hotkeys-settings");
    const root = setting.settingEl.createDiv("os-hotkeys-body");
    root.createEl("p", { text: t("listNote"), cls: "os-hotkeys-muted" });

    const toolbar = root.createDiv("os-hotkeys-toolbar");
    const search = new SearchComponent(toolbar)
      .setPlaceholder(t("filterPlaceholder"))
      .setValue(this.filter)
      .onChange((value) => {
        this.filter = value;
        void this.renderTable();
      });
    this.search = search;

    toolbar
      .createEl("button", { text: t("addCommand"), cls: "mod-cta" })
      .addEventListener("click", () => this.pickCommand());

    const tableEl = root.createDiv("os-hotkeys-table-wrap");
    this.tableEl = tableEl;
    this.unsubscribe?.();
    const unsubscribe = plugin.onProfilesChanged(() => {
      // Don't pull the row out from under someone who is recording a hotkey.
      if (!this.capturingId) this.requestRender();
    });
    this.unsubscribe = unsubscribe;
    void this.renderTable();

    return () => {
      unsubscribe();
      // A newer render may already own these; only clear what this one set up.
      if (this.unsubscribe === unsubscribe) this.unsubscribe = null;
      if (this.tableEl === tableEl) {
        this.stopCapture();
        this.tableEl = null;
      }
    };
  }

  hide(): void {
    this.stopCapture();
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.pinned.clear();
    this.tableEl = null;
    super.hide();
  }

  private async renderTable(): Promise<void> {
    const seq = ++this.renderSeq;
    const { plugin } = this;
    const columns = this.columns();
    const views = await Promise.all(columns.map((os) => plugin.readProfile(os)));
    const wrap = this.tableEl;
    if (seq !== this.renderSeq || !wrap) return;
    wrap.empty();

    const ids = new Set<string>(this.pinned);
    for (const view of views) for (const id of Object.keys(view.keys)) ids.add(id);

    // Which commands answer to each shortcut on each OS, counting defaults, as the built-in tab does.
    const pressed = columns.map((os, i) => this.pressedMap(os, views[i]));
    // A command that collides with a listed one is listed too, so both sides of a conflict are visible.
    for (const id of [...ids]) {
      if (!plugin.findCommand(id)) continue;
      columns.forEach((os, i) => {
        for (const hotkey of this.hotkeysIn(views[i], id)) {
          for (const other of pressed[i].get(pressedId(os, hotkey)) ?? []) ids.add(other);
        }
      });
    }

    const query = this.filter.trim().toLowerCase();
    const rows = [...ids]
      .map((id) => ({ id, command: plugin.findCommand(id) }))
      .filter(({ id, command }) => !query || `${command?.name ?? ""} ${id}`.toLowerCase().includes(query))
      .sort((a, b) => (a.command?.name ?? a.id).localeCompare(b.command?.name ?? b.id));

    const table = wrap.createEl("table", { cls: "os-hotkeys-table" });
    const headRow = table.createEl("thead").createEl("tr");
    headRow.createEl("th", { text: t("colCommand"), cls: "os-hotkeys-col-command" });
    columns.forEach((os, i) => {
      const active = os === plugin.os;
      const th = headRow.createEl("th", { cls: active ? "is-active" : "is-inactive" });
      th.createSpan({ text: OS_LABEL[os], cls: "os-hotkeys-os-name" });
      if (active) {
        th.createSpan({ text: t("thisDevice"), cls: "os-hotkeys-badge" });
      } else if (views[i].source === "shared") {
        const note = th.createSpan({ text: t("noProfile"), cls: "os-hotkeys-tag" });
        setTooltip(note, t("notSplitYet"));
      }
    });

    const body = table.createEl("tbody");
    if (rows.length === 0) {
      body
        .createEl("tr")
        .createEl("td", { text: ids.size === 0 ? t("empty") : t("noMatch"), cls: "os-hotkeys-placeholder" })
        .setAttr("colspan", String(columns.length + 1));
      return;
    }

    for (const { id, command } of rows) {
      const tr = body.createEl("tr");
      const nameCell = tr.createEl("td", { cls: "os-hotkeys-col-command" });
      if (command) {
        nameCell.createDiv({ text: command.name, cls: "setting-item-name" });
      } else {
        nameCell.createDiv({ text: id, cls: "os-hotkeys-command-id" });
        nameCell.createDiv({ text: t("unknownCommand"), cls: "os-hotkeys-muted" });
      }
      columns.forEach((os, i) => {
        const td = tr.createEl("td", { cls: os === plugin.os ? "is-active" : "is-inactive" });
        this.renderCell(td, id, os, views[i], columns, views, pressed[i]);
      });
    }
  }

  /** The hotkeys a command has in a profile: its own if set there, otherwise the defaults. */
  private hotkeysIn(view: ProfileView, id: string): HotkeyDef[] {
    return has(view.keys, id) ? (view.keys[id] ?? []) : this.plugin.defaultHotkeys(id);
  }

  /** Shortcut → ids of the existing commands it triggers on that OS. */
  private pressedMap(os: OsId, view: ProfileView): Map<string, string[]> {
    const map = new Map<string, string[]>();
    for (const { id } of this.plugin.listCommands()) {
      for (const key of new Set(this.hotkeysIn(view, id).map((hotkey) => pressedId(os, hotkey)))) {
        const list = map.get(key);
        if (list) list.push(id);
        else map.set(key, [id]);
      }
    }
    return map;
  }

  private renderCell(
    td: HTMLElement,
    id: string,
    os: OsId,
    view: ProfileView,
    columns: OsId[],
    views: ProfileView[],
    pressed: Map<string, string[]>,
  ): void {
    const { plugin } = this;
    const active = os === plugin.os;
    const customized = has(view.keys, id);
    const effective = this.hotkeysIn(view, id);
    const known = plugin.findCommand(id) !== undefined;

    // Chips and buttons use the same elements and classes as Obsidian's own Hotkeys tab,
    // so they look and react to hover exactly like it, in any theme.
    const cell = td.createDiv("os-hotkeys-cell");
    const list = cell.createDiv("setting-command-hotkeys");
    const capturing = active && this.capturingId === id;
    for (const hotkey of effective) {
      const chip = list.createSpan({
        cls: "setting-hotkey",
        text: hotkeyParts(os, hotkey).join(os === "mac" ? " " : " + "),
      });
      // Same marking and wording as the built-in tab: a red chip that names what it collides with.
      const others = known ? (pressed.get(pressedId(os, hotkey)) ?? []).filter((other) => other !== id) : [];
      if (others.length > 0) {
        chip.addClass("has-conflict");
        setTooltip(
          chip,
          others.length === 1
            ? t("conflictOne", { command: plugin.findCommand(others[0])?.name ?? others[0] })
            : t("conflictMany", { count: String(others.length) }),
        );
      }
      if (!active) continue;
      const remove = chip.createSpan({ cls: "setting-hotkey-icon setting-delete-hotkey" });
      setIcon(remove, "lucide-x");
      setTooltip(remove, t("removeHotkey"));
      remove.addEventListener("click", () => void this.removeHotkey(id, hotkey));
    }
    if (effective.length === 0 && !capturing) {
      list.createSpan({ cls: "setting-hotkey mod-empty", text: t("unbound") });
    }
    if (!active) return;
    if (capturing) list.createSpan({ cls: "setting-hotkey mod-active", text: t("pressKeys") });

    const actions = cell.createDiv("os-hotkeys-actions");

    // Offer "use the other OS's setting" only where the two actually differ.
    const sources = columns
      .map((other, i) => ({ other, view: views[i] }))
      .filter(({ other, view: otherView }) => {
        if (other === os) return false;
        const otherCustomized = has(otherView.keys, id);
        if (otherCustomized !== customized) return true;
        return customized && !sameHotkeys(otherView.keys[id] ?? [], effective);
      });
    if (sources.length === 1) {
      const [{ other, view: otherView }] = sources;
      this.iconButton(actions, "os-hotkeys-copy-button", "lucide-copy", t("copyFrom", { os: OS_LABEL[other] }), () =>
        void this.copyFrom(id, otherView),
      );
    } else if (sources.length > 1) {
      this.iconButton(actions, "os-hotkeys-copy-button", "lucide-copy", t("copyFrom", { os: "…" }), (evt) => {
        const menu = new Menu();
        for (const { other, view: otherView } of sources) {
          menu.addItem((item) =>
            item.setTitle(t("copyFrom", { os: OS_LABEL[other] })).onClick(() => void this.copyFrom(id, otherView)),
          );
        }
        menu.showAtMouseEvent(evt);
      });
    }
    if (customized) {
      this.iconButton(actions, "setting-restore-hotkey-button", "lucide-rotate-ccw", t("restoreDefault"), () =>
        void this.restoreDefault(id),
      );
    }
    const add = this.iconButton(actions, "setting-add-hotkey-button", "lucide-plus-circle", t("addHotkey"), () => {
      // Like the built-in tab, a second click on the button stops recording.
      if (this.capturingId === id) {
        this.stopCapture();
        void this.renderTable();
      } else {
        this.startCapture(id);
      }
    });
    add.toggleClass("mod-active", capturing);
  }

  private iconButton(
    parent: HTMLElement,
    cls: string,
    icon: string,
    label: string,
    onClick: (evt: MouseEvent) => void,
  ): HTMLElement {
    const button = parent.createSpan({ cls: `clickable-icon ${cls}` });
    setIcon(button, icon);
    setTooltip(button, label);
    button.addEventListener("click", onClick);
    return button;
  }

  // ---- changes to this OS's profile ----------------------------------------------------------

  private effectiveHotkeys(id: string): HotkeyDef[] {
    return this.plugin.customHotkeys(id) ?? this.plugin.defaultHotkeys(id);
  }

  private async removeHotkey(id: string, hotkey: HotkeyDef): Promise<void> {
    const target = hotkeyId(hotkey);
    const next = this.effectiveHotkeys(id).filter((h) => hotkeyId(h) !== target);
    this.pinned.add(id);
    if (next.length === 0 && this.plugin.defaultHotkeys(id).length === 0) {
      // Nothing left and nothing to suppress: same as never having customized it.
      await this.plugin.resetHotkeys(id);
    } else {
      await this.plugin.setHotkeys(id, next);
    }
    await this.renderTable();
  }

  private async restoreDefault(id: string): Promise<void> {
    this.pinned.add(id);
    await this.plugin.resetHotkeys(id);
    await this.renderTable();
  }

  private async copyFrom(id: string, source: ProfileView): Promise<void> {
    this.pinned.add(id);
    if (has(source.keys, id)) await this.plugin.setHotkeys(id, source.keys[id] ?? []);
    else await this.plugin.resetHotkeys(id);
    await this.renderTable();
  }

  private async confirmCopyAll(source: OsId): Promise<void> {
    const view = await this.plugin.readProfile(source);
    const current = await this.plugin.readProfile(this.plugin.os);
    const names = {
      source: OS_LABEL[source],
      target: OS_LABEL[this.plugin.os],
      count: String(Object.keys(current.keys).length),
      sourceCount: String(Object.keys(view.keys).length),
    };
    const body = [t("copyAllConfirmBody", names)];
    if (view.source === "shared") body.push(t("copyAllSharedNote", names));
    new ConfirmModal(this.app, t("copyAllConfirmTitle", names), body, t("copyAllIrreversible"), async () => {
      await this.plugin.replaceProfile(view.keys);
      new Notice(t("copiedAll", names));
      await this.renderTable();
    }).open();
  }

  private pickCommand(): void {
    new CommandPicker(this.app, this.plugin.listCommands(), (command) => {
      this.pinned.add(command.id);
      this.filter = "";
      this.search?.setValue("");
      this.startCapture(command.id);
    }).open();
  }

  // ---- recording a hotkey --------------------------------------------------------------------

  private startCapture(id: string): void {
    this.stopCapture();
    this.capturingId = id;
    // A scope with no parent swallows every key while recording, exactly like Obsidian's own recorder.
    const scope = new Scope();
    scope.register(null, null, (evt, ctx) => {
      if (evt.isComposing || evt.key === "Process") return false;
      const isMac = this.plugin.os === "mac";
      const modifiers = decompileModifiers(ctx.modifiers, isMac);
      const key = ctx.vkey;
      if (modifiers.length === 0 && key === "Escape") {
        this.stopCapture();
        void this.renderTable();
        return false;
      }
      if (isBindable(modifiers, key)) void this.commitCapture(id, { modifiers, key });
      return false;
    });
    this.captureScope = scope;
    this.app.keymap.pushScope(scope);
    void this.renderTable().then(() => {
      this.tableEl?.querySelector(".setting-hotkey.mod-active")?.scrollIntoView({ block: "nearest" });
    });
  }

  private stopCapture(): void {
    if (this.captureScope) this.app.keymap.popScope(this.captureScope);
    this.captureScope = null;
    this.capturingId = null;
  }

  private async commitCapture(id: string, hotkey: HotkeyDef): Promise<void> {
    this.stopCapture();
    const current = this.effectiveHotkeys(id);
    if (current.some((h) => hotkeyId(h) === hotkeyId(hotkey))) {
      new Notice(t("alreadyAssigned"));
    } else {
      await this.plugin.setHotkeys(id, [...current, hotkey]);
    }
    await this.renderTable();
  }
}

class CommandPicker extends FuzzySuggestModal<CommandInfo> {
  constructor(
    app: App,
    private commands: CommandInfo[],
    private onPick: (command: CommandInfo) => void,
  ) {
    super(app);
    this.setPlaceholder(t("pickCommand"));
  }

  getItems(): CommandInfo[] {
    return this.commands;
  }

  getItemText(command: CommandInfo): string {
    return command.name;
  }

  onChooseItem(command: CommandInfo): void {
    this.onPick(command);
  }
}

class ConfirmModal extends Modal {
  constructor(
    app: App,
    private heading: string,
    private body: string[],
    private warning: string,
    private onConfirm: () => Promise<void>,
  ) {
    super(app);
  }

  onOpen(): void {
    this.setTitle(this.heading);
    for (const text of this.body) this.contentEl.createEl("p", { text });
    this.contentEl.createEl("p", { text: this.warning, cls: "mod-warning" });
    new Setting(this.contentEl)
      .addButton((button) =>
        button
          .setButtonText(t("copyAllConfirm"))
          .setDestructive()
          .setCta()
          .onClick(async () => {
            this.close();
            await this.onConfirm();
          }),
      )
      .addButton((button) => button.setButtonText(t("cancel")).onClick(() => this.close()));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
