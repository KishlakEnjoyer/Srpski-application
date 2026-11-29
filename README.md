<p align="center">
  <img src="apps/learner/public/icon.png" width="80" height="80" alt="">
</p>

<h1 align="center">Srpski</h1>

<p align="center"><strong>Serbian from the first letter</strong></p>
<p align="center">
  Read Serbian in both scripts, practise everyday conversations with Mile, and keep your progress on your device.
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#для-учеников">Для учеников</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="ROADMAP.md">Roadmap</a>
</p>

[![Srpski home screen with Mile, a Latin and Cyrillic preview, learner stats, and the course carousel](docs/screenshots/home.png)](docs/screenshots/home.png)

> **Early beta.** Srpski is available to build from source. The lessons and exercises are ready for trial use and await linguistic review. See the [release instructions](docs/RELEASE.md) for the Windows installer and hosted web beta.

## What you can practise

- Learn **all 30 letters** in Latin and Cyrillic, then drill them in either direction.
- Follow **44 lessons in the general course** with short theory sections, optional lesson checks, and a 20-question final. Explore seven shorter courses on topics such as food, sport, and moving to Serbia.
- **Order tea, introduce yourself, or ask for directions with Mile.** Choose a reply, check the explanation, and return later to write a phrase from memory.
- **Build your own dictionary** with words from the course and your own entries. Review them on a spaced schedule or practise exercises from the lessons you have reached.

The general course includes material labelled A0 through B2. The interface is available in Russian and English. Speaker icons on words and dialogue lines open the Serbian text in Google Translate. [Curriculum sources](docs/LINGUISTIC_SOURCES.md) · [Pronunciation](docs/AUDIO.md)

## Screenshots

<table>
  <tr>
    <th align="left">The general course</th>
    <th align="left">The alphabet on mobile</th>
  </tr>
  <tr>
    <td width="70%" valign="top">
      <a href="docs/screenshots/course.png"><img src="docs/screenshots/course.png" alt="The general course opens with Serbian language history and the alphabet"></a>
    </td>
    <td width="30%" valign="top">
      <a href="docs/screenshots/alphabet.png"><img src="docs/screenshots/alphabet.png" alt="The mobile alphabet chart pairs each Cyrillic letter with its Latin equivalent"></a>
    </td>
  </tr>
</table>

### A dialogue with Mile

[![In the café, a correct reply to Mile is highlighted in green with an explanation](docs/screenshots/dialogue.png)](docs/screenshots/dialogue.png)

## Для учеников

Открой **Курсы → Сербский с нуля** и начни с истории языка и алфавита. Заказать чай по-сербски можно в разделе **Тренажёр → Диалоги с Миле**. Свои слова и переводы добавляй в **Словарь**. После публикации беты установщик для Windows появится в разделе **Releases** на GitHub.

## Run locally

Install Node.js 24 or newer, pnpm 11.25.0, and Rust stable. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
```

### Browser

Install the WebAssembly target and the matching bindings tool, then build and serve the app.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.129 --locked
pnpm build
pnpm preview
```

Open [localhost:4173](http://127.0.0.1:4173). The production web build is in `apps/learner/dist` and can be served by a static host over HTTPS. After the first successful online load, the browser can reopen the app offline. Google Translate playback uses an internet connection.

### macOS

Install the Xcode Command Line Tools if needed with `xcode-select --install`. The verified desktop target is Mac with Apple Silicon.

```sh
pnpm desktop:build --bundles app
open target/release/bundle/macos/Srpski.app
```

This produces a locally signed app. See the [platform verification notes](docs/PLATFORM_SUPPORT.md) for distribution status and verified targets.

### Windows x64

Install the Visual Studio C++ Build Tools and the Edge WebView2 Runtime. Build from the repository root on Windows.

```powershell
pnpm desktop:build --target x86_64-pc-windows-msvc --bundles nsis -- --locked
```

Tauri writes the per-user setup executable to `target/x86_64-pc-windows-msvc/release/bundle/nsis/`. See the [release instructions](docs/RELEASE.md) for the automated build and download flow.

## Data and backups

Progress, saved words, and writing drafts stay in IndexedDB in the browser or SQLite in the desktop app. Use **Settings → Local learning data** to export and import a JSON backup when moving between devices.

## Development

Use `pnpm dev` for the web learner and `pnpm desktop` for the Tauri learner. Both use the same React interface and Rust learning engine. Browsers run the engine through WebAssembly.

<details>
<summary>Verification commands</summary>

```sh
pnpm content:check
pnpm check:types
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm exec playwright install chromium webkit
pnpm test:e2e
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
```

</details>

| Path                                                 | What lives there                                          |
| ---------------------------------------------------- | --------------------------------------------------------- |
| [`apps/learner`](apps/learner)                       | React application and Tauri host                          |
| [`crates`](crates)                                   | Learning engine, SQLite storage, and WebAssembly bindings |
| [`packages`](packages)                               | Shared UI, translations, adapters, and content contracts  |
| [`content/seed`](content/seed)                       | Bundled curriculum                                        |
| [`tools/content-validator`](tools/content-validator) | Content checks and local audio and image authoring tools  |

[Project specification](PROJECT_SPEC.md) · [Architecture](docs/ARCHITECTURE.md) · [Content schema](docs/CONTENT_SCHEMA.md) · [Curriculum images](docs/CONTENT_IMAGES.md) · [Brand assets](docs/BRANDING.md) · [License](LICENSE)
