# OS Hotkeys

Keep a separate hotkey profile per operating system in Obsidian. A shortcut set as `Command + N` on macOS no longer turns into `Ctrl + N` on Windows: each OS reads and writes its own `hotkeys-<os>.json`.

Obsidian 단축키를 운영체제별로 따로 관리하는 플러그인입니다.
macOS에서 `Command + N`으로 지정한 단축키가 Windows에서 `Ctrl + N`으로 따라오는 문제를 없앱니다.

## 동작 방식

Obsidian은 사용자 단축키를 `.obsidian/hotkeys.json` 하나에 저장합니다. 이 플러그인은 Obsidian이 그 파일 대신
현재 OS의 파일을 읽고 쓰도록 바꿉니다.

| OS | 파일 |
| --- | --- |
| Windows | `.obsidian/hotkeys-win.json` |
| macOS (iPhone, iPad 포함) | `.obsidian/hotkeys-mac.json` |
| Linux (Android 포함) | `.obsidian/hotkeys-linux.json` |

- 파일을 바꿔치기하지 않습니다. Obsidian이 OS별 파일을 직접 바라보므로 전환 지연이 없습니다.
- Obsidian 기본 **단축키** 설정에서 바꾼 내용도 현재 OS의 파일에만 저장됩니다.
- 어떤 OS에서 처음 실행하면 기존 `hotkeys.json`을 복사해 그 OS의 파일을 만듭니다. 이후 `hotkeys.json`은 건드리지 않습니다.
- 각 기기는 자기 OS의 파일만 씁니다. 동기화로 다른 기기에서 파일이 바뀌면 즉시 다시 읽어 적용합니다.
- 플러그인을 끄면 Obsidian은 다시 `hotkeys.json`을 사용합니다.

## 설정 화면

**설정 → OS Hotkeys**에 Windows와 macOS 열을 가진 표가 나옵니다(Linux에서 열면 Linux 열이 추가됩니다).

- 한 OS에서라도 직접 지정한 단축키가 있는 명령만 표시합니다.
- 현재 기기의 OS 열만 편집할 수 있고, 다른 열은 참고용입니다.
- 같은 단축키라도 Windows 열에는 `Ctrl + Shift + B`, macOS 열에는 `⌘ ⇧ B`로 표시됩니다.
- 행마다 단축키 추가, 삭제, 다른 OS 설정 가져오기, 기본값 되돌리기를 할 수 있습니다.

## 설치

**릴리스에서 받기**

1. [Releases](https://github.com/dajhiro/obsidian-os-hotkeys/releases/latest)에서 최신 버전의 `os-hotkeys-<버전>.zip`을 받습니다.
2. 압축을 풀어 `os-hotkeys` 폴더를 보관소의 `.obsidian/plugins/` 아래에 넣습니다.
3. Obsidian을 다시 시작하고 **설정 → 커뮤니티 플러그인**에서 **OS Hotkeys**를 켭니다.

**BRAT으로 설치**: [BRAT](https://github.com/TfTHacker/obsidian42-brat) 플러그인에서 `dajhiro/obsidian-os-hotkeys`를 추가하면 업데이트까지 자동으로 받습니다.

## 동기화

- **Obsidian Sync**: 설정 → Sync에서 **Core plugin settings**(코어 플러그인 설정)를 켜야 `hotkeys-*.json`이 동기화됩니다.
  플러그인 자체를 다른 기기로 보내려면 **Active community plugin list**와 **Installed community plugins**도 켭니다.
- iCloud, Syncthing, Git 등 폴더 단위 동기화는 별도 설정이 필요 없습니다.

## 개발

```bash
npm install
```

```bash
npm run dev
```

`npm run build`는 타입 검사 후 `main.js`를 만들고, `npm run package`는 `release/os-hotkeys-<버전>.zip`까지 만듭니다.

## 릴리스

`npm version patch`(또는 `minor`, `major`)를 실행하면 `package.json`, `manifest.json`, `versions.json`의 버전이 함께 올라가고 태그가 만들어집니다.
태그를 푸시하거나 GitHub에서 같은 이름의 태그로 릴리스를 만들면, GitHub Actions가 빌드해서 `main.js`, `manifest.json`, `styles.css`와 zip을 릴리스에 올립니다.
태그 이름은 `v` 없이 `manifest.json`의 버전과 같아야 합니다.

## 참고

Obsidian의 비공개 내부 API(`app.hotkeyManager`, `vault.readConfigJson` / `writeConfigJson`)를 사용합니다.
Obsidian 1.15.1과 1.16.2에서 동작을 확인했습니다. 이후 버전에서 내부 구조가 바뀌면 수정이 필요할 수 있습니다.

## 라이선스

[MIT](LICENSE)
