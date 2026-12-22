const en = {
  heading: "Hotkeys by operating system",
  intro:
    "This device runs {os}. Hotkey changes made here or in Obsidian's own Hotkeys settings are saved to {file} and apply to {os} only.",
  listNote: "Only commands with a customized hotkey on at least one operating system are listed.",
  filterPlaceholder: "Filter commands…",
  addCommand: "Add command",
  copyAllFrom: "Copy all from {os}",
  copyAllConfirmTitle: "Replace all {target} hotkeys?",
  copyAllConfirmBody:
    "Every custom hotkey for {target} will be replaced with the {source} set. Hotkeys for {source} are not changed.",
  copyAllConfirm: "Replace",
  cancel: "Cancel",
  copiedAll: "Copied {source} hotkeys to {target}.",
  colCommand: "Command",
  thisDevice: "This device",
  notSplitYet: "Not set up yet. Showing the shared hotkeys.json.",
  noProfile: "Not set up yet",
  defaultTag: "default",
  unbound: "No hotkey",
  none: "—",
  pressKeys: "Press hotkey…",
  cancelCapture: "Cancel (Esc)",
  addHotkey: "Add hotkey",
  removeHotkey: "Remove",
  restoreDefault: "Restore default",
  copyFrom: "Use {os} setting",
  unknownCommand: "Command not available on this device",
  empty: "No customized hotkeys yet. Add a command to start.",
  noMatch: "No commands match the filter.",
  pickCommand: "Choose a command to assign a hotkey…",
  alreadyAssigned: "That hotkey is already assigned to this command.",
};

type Strings = typeof en;

const ko: Strings = {
  heading: "OS별 단축키",
  intro:
    "이 기기는 {os}입니다. 여기 또는 Obsidian 기본 단축키 설정에서 바꾼 내용은 {file}에 저장되며 {os}에만 적용됩니다.",
  listNote: "한 OS에서라도 직접 지정한 단축키가 있는 명령만 표시합니다.",
  filterPlaceholder: "명령 검색…",
  addCommand: "명령 추가",
  copyAllFrom: "{os} 설정 전체 가져오기",
  copyAllConfirmTitle: "{target} 단축키를 모두 바꿀까요?",
  copyAllConfirmBody:
    "{target}에 지정한 단축키가 모두 {source} 설정으로 바뀝니다. {source} 쪽 단축키는 바뀌지 않습니다.",
  copyAllConfirm: "바꾸기",
  cancel: "취소",
  copiedAll: "{source} 단축키를 {target}에 적용했습니다.",
  colCommand: "명령",
  thisDevice: "현재 기기",
  notSplitYet: "아직 설정 전입니다. 공용 hotkeys.json 내용을 표시합니다.",
  noProfile: "아직 설정 전",
  defaultTag: "기본값",
  unbound: "단축키 없음",
  none: "—",
  pressKeys: "단축키를 누르세요…",
  cancelCapture: "취소 (Esc)",
  addHotkey: "단축키 추가",
  removeHotkey: "삭제",
  restoreDefault: "기본값으로 되돌리기",
  copyFrom: "{os} 설정 가져오기",
  unknownCommand: "이 기기에 없는 명령",
  empty: "직접 지정한 단축키가 아직 없습니다. 명령을 추가해 시작하세요.",
  noMatch: "검색어와 일치하는 명령이 없습니다.",
  pickCommand: "단축키를 지정할 명령을 고르세요…",
  alreadyAssigned: "이 명령에 이미 지정된 단축키입니다.",
};

function language(): string {
  try {
    return window.localStorage.getItem("language") || "en";
  } catch {
    return "en";
  }
}

export function t(key: keyof Strings, vars: Record<string, string> = {}): string {
  const table = language().startsWith("ko") ? ko : en;
  return table[key].replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? "");
}
