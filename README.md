# OS Hotkeys

Keep a separate hotkey profile per operating system in Obsidian.

Obsidian stores `Command` on macOS and `Ctrl` on Windows as the same modifier, so a shortcut set as `Command + N` on a Mac turns into `Ctrl + N` on a synced Windows machine. With this plugin each operating system has its own set of hotkeys, and switching between them needs no action from you.

![The settings tab with a Windows column and a macOS column](./docs/screenshot.png)

[한국어 설명](#한국어)

## How it works

Obsidian keeps custom hotkeys in a single file, `.obsidian/hotkeys.json`. While the plugin is on, Obsidian reads and writes the file for the current operating system instead:

| Operating system | File |
| --- | --- |
| Windows | `.obsidian/hotkeys-win.json` |
| macOS, iPhone, iPad | `.obsidian/hotkeys-mac.json` |
| Linux, Android | `.obsidian/hotkeys-linux.json` |

- Nothing is swapped on disk. Obsidian looks at the right file directly, so there is no delay when you open the vault on another OS.
- Changes made in Obsidian's own **Hotkeys** settings are saved to the current OS's file only.
- The first time an OS runs the plugin, its file starts as a copy of the existing `hotkeys.json`. After that, `hotkeys.json` is left untouched.
- Each device writes only its own OS's file. When sync brings in a change to that file, it is applied right away.
- Turn the plugin off and Obsidian goes back to `hotkeys.json`.

## Settings

**Settings → OS Hotkeys** shows a table with a Windows column and a macOS column. A Linux column is added when you open the vault on Linux.

- Only commands with a customized hotkey on at least one OS are listed.
- You can edit the column of the OS you are on. The other columns are for reference.
- The same hotkey is written the way each OS shows it: `Ctrl + Shift + B` under Windows, `⌘ ⇧ B` under macOS.
- For each command you can add or remove a hotkey, take over the other OS's setting, or restore the default.

## Installation

In Obsidian, open **Settings → Community plugins → Browse**, search for **OS Hotkeys**, then install and enable it. The plugin is also on the [community directory](https://community.obsidian.md/plugins/os-hotkeys).

To install it by hand:

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/dajhiro/obsidian-os-hotkeys/releases/latest).
2. Put them in a new folder, `.obsidian/plugins/os-hotkeys/`, inside your vault.
3. Restart Obsidian and turn on **OS Hotkeys** under **Settings → Community plugins**.

## Syncing

- **Obsidian Sync**: turn on **Core plugin settings** in the Sync settings so the `hotkeys-*.json` files are synced. To send the plugin itself to other devices, also turn on **Active community plugin list** and **Installed community plugins**.
- Folder-based sync such as iCloud, Syncthing or Git needs no extra setup.

## Good to know

- The plugin works entirely inside your vault. It makes no network requests, collects no data and reads no files outside the vault.
- Obsidian has no public API for custom hotkeys, so the plugin relies on undocumented internals (`app.hotkeyManager`, `vault.readConfigJson` and `vault.writeConfigJson`). A future Obsidian update could require a plugin update.
- Default hotkeys shown in another OS's column are the defaults of the device you are on, which can differ from that OS's real defaults.
- Tested with Obsidian 1.15.1 and 1.16.2.

## Development

```bash
npm install
```

```bash
npm run dev
```

To test in a real vault, put the path of that vault's plugin folder (for example `C:\Vault\.obsidian\plugins\os-hotkeys`) in a file named `.dev-target` next to `package.json`. `npm run dev` and `npm run build` then also copy `main.js`, `manifest.json` and `styles.css` there, and with the [Hot-Reload](https://github.com/pjeby/hot-reload) plugin enabled in that vault the plugin reloads on every change.

`npm run lint` runs Obsidian's lint rules, `npm run build` type-checks and builds `main.js`, and `npm run package` also creates a zip of the plugin folder under `release/` for local testing.

To release, add a section for the new version to `CHANGELOG.md`, run `npm version patch` (or `minor`, `major`), push, and publish a GitHub release whose tag equals the new version, without a `v` prefix. GitHub Actions then builds the plugin, attaches `main.js`, `manifest.json` and `styles.css` with build attestations, and uses the changelog section as the release notes.

## License

[MIT](LICENSE)

---

## 한국어

Obsidian 단축키를 운영체제별로 따로 관리하는 플러그인입니다. macOS에서 `Command + N`으로 지정한 단축키가 Windows에서 `Ctrl + N`으로 따라오는 문제를 없앱니다.

### 동작 방식

플러그인이 켜져 있는 동안 Obsidian은 `.obsidian/hotkeys.json` 대신 현재 OS의 파일을 읽고 씁니다.

| OS | 파일 |
| --- | --- |
| Windows | `.obsidian/hotkeys-win.json` |
| macOS, iPhone, iPad | `.obsidian/hotkeys-mac.json` |
| Linux, Android | `.obsidian/hotkeys-linux.json` |

- 파일을 바꿔치기하지 않습니다. Obsidian이 OS별 파일을 직접 바라보므로 전환 지연이 없습니다.
- Obsidian 기본 **단축키** 설정에서 바꾼 내용도 현재 OS의 파일에만 저장됩니다.
- 어떤 OS에서 처음 실행하면 기존 `hotkeys.json`을 복사해 그 OS의 파일을 만듭니다. 이후 `hotkeys.json`은 건드리지 않습니다.
- 각 기기는 자기 OS의 파일만 씁니다. 동기화로 그 파일이 바뀌면 즉시 다시 읽어 적용합니다.
- 플러그인을 끄면 Obsidian은 다시 `hotkeys.json`을 사용합니다.

### 설정 화면

**설정 → OS Hotkeys**에 Windows와 macOS 열을 가진 표가 나옵니다. Linux에서 열면 Linux 열이 추가됩니다.

- 한 OS에서라도 직접 지정한 단축키가 있는 명령만 표시합니다.
- 현재 기기의 OS 열만 편집할 수 있고, 다른 열은 참고용입니다.
- 같은 단축키라도 Windows 열에는 `Ctrl + Shift + B`, macOS 열에는 `⌘ ⇧ B`로 표시됩니다.
- 명령마다 단축키 추가, 삭제, 다른 OS 설정 가져오기, 기본값 되돌리기를 할 수 있습니다.

### 설치

Obsidian의 **설정 → 커뮤니티 플러그인 → 탐색**에서 **OS Hotkeys**를 검색해 설치하고 켭니다.

직접 설치하려면:

1. [최신 릴리스](https://github.com/dajhiro/obsidian-os-hotkeys/releases/latest)에서 `main.js`, `manifest.json`, `styles.css`를 받습니다.
2. 보관소 안에 `.obsidian/plugins/os-hotkeys/` 폴더를 만들고 세 파일을 넣습니다.
3. Obsidian을 다시 시작하고 **설정 → 커뮤니티 플러그인**에서 **OS Hotkeys**를 켭니다.

### 동기화

- **Obsidian Sync**: Sync 설정에서 **Core plugin settings**를 켜야 `hotkeys-*.json`이 동기화됩니다. 플러그인 자체를 다른 기기로 보내려면 **Active community plugin list**와 **Installed community plugins**도 켭니다.
- iCloud, Syncthing, Git 등 폴더 단위 동기화는 별도 설정이 필요 없습니다.

### 참고

- 보관소 안에서만 동작합니다. 네트워크 요청, 데이터 수집, 보관소 밖 파일 접근이 없습니다.
- Obsidian에 사용자 단축키용 공개 API가 없어 비공개 내부 API를 사용합니다. 이후 Obsidian 업데이트에 맞춰 플러그인 수정이 필요할 수 있습니다.
