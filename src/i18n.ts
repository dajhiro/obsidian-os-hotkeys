import { getLanguage } from "obsidian";

const en = {
  heading: "Hotkeys by operating system",
  intro:
    "This device runs {os}. Hotkey changes made here or in Obsidian's own Hotkeys settings are saved to {file} and apply to {os} only.",
  listNote: "Only commands with a customized hotkey on at least one operating system are listed.",
  filterPlaceholder: "Filter...",
  addCommand: "Add command",
  copyAllFrom: "Copy all from {os}",
  copyAllButton: "Copy all",
  copyAllWarning: "Replaces every {target} hotkey. This cannot be undone.",
  copyAllConfirmTitle: "Replace all {target} hotkeys?",
  copyAllConfirmBody:
    "The hotkeys you set for {count} commands on {target} will be removed and replaced with the {source} set ({sourceCount} commands). Hotkeys for {source} are not changed.",
  copyAllSharedNote: "{source} has no hotkeys of its own yet, so the shared hotkeys.json is used.",
  copyAllIrreversible: "This cannot be undone.",
  copyAllConfirm: "Replace all",
  cancel: "Cancel",
  copiedAll: "Copied {source} hotkeys to {target}.",
  colCommand: "Command",
  thisDevice: "This device",
  notSplitYet: "Not set up yet. Showing the shared hotkeys.json.",
  noProfile: "Not set up yet",
  unbound: "Blank",
  pressKeys: "Press hotkey...",
  addHotkey: "Customize this command",
  removeHotkey: "Delete hotkey",
  restoreDefault: "Restore default",
  conflictOne: "This hotkey conflicts with \u201C{command}\u201D",
  conflictMany: "This hotkey conflicts with {count} other commands",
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
  filterPlaceholder: "필터...",
  addCommand: "명령 추가",
  copyAllFrom: "{os} 설정 전체 가져오기",
  copyAllButton: "전체 가져오기",
  copyAllWarning: "{target} 단축키를 모두 덮어씁니다. 되돌릴 수 없습니다.",
  copyAllConfirmTitle: "{target} 단축키를 모두 바꿀까요?",
  copyAllConfirmBody:
    "{target}에서 직접 지정한 명령 {count}개의 단축키가 지워지고, {source} 설정(명령 {sourceCount}개)으로 바뀝니다. {source} 쪽 단축키는 바뀌지 않습니다.",
  copyAllSharedNote: "{source}에는 아직 따로 지정한 단축키가 없어, 공용 hotkeys.json 내용을 가져옵니다.",
  copyAllIrreversible: "이 작업은 되돌릴 수 없습니다.",
  copyAllConfirm: "모두 바꾸기",
  cancel: "취소",
  copiedAll: "{source} 단축키를 {target}에 적용했습니다.",
  colCommand: "명령",
  thisDevice: "현재 기기",
  notSplitYet: "아직 설정 전입니다. 공용 hotkeys.json 내용을 표시합니다.",
  noProfile: "아직 설정 전",
  unbound: "미할당됨",
  pressKeys: "키를 눌러주세요...",
  addHotkey: "명령어 사용자 지정하기",
  removeHotkey: "단축키 제거",
  restoreDefault: "기본값 복원",
  conflictOne: '해당 단축키는 "{command}"와 중복합니다',
  conflictMany: "해당 단축키는 {count}개의 명령과 중복합니다",
  copyFrom: "{os} 설정 가져오기",
  unknownCommand: "이 기기에 없는 명령",
  empty: "직접 지정한 단축키가 아직 없습니다. 명령을 추가해 시작하세요.",
  noMatch: "검색어와 일치하는 명령이 없습니다.",
  pickCommand: "단축키를 지정할 명령을 고르세요…",
  alreadyAssigned: "이 명령에 이미 지정된 단축키입니다.",
};

export function t(key: keyof Strings, vars: Record<string, string> = {}): string {
  const table = getLanguage().startsWith("ko") ? ko : en;
  return table[key].replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? "");
}
