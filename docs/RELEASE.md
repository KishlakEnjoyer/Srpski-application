# Beta releases

The first public beta has two delivery paths. GitHub Pages hosts the browser learner. GitHub Releases holds the Windows x64 setup executable. Run the workflows in a connected GitHub repository after settling distribution rights for the project assets.

## Windows x64 installer

The Windows installer workflow builds an NSIS executable on a GitHub-hosted Windows runner. It installs the result for the current user and checks that Srpski opens a window and initializes its local SQLite database. Each successful build uploads the setup executable with `SHA256SUMS.txt` as the `srpski-windows-x64` artifact.

- Use **Actions → Windows installer → Run workflow** to generate an artifact from the current branch.
- Use a tag matching the Tauri version, for example `v0.1.0`, to also create a draft GitHub prerelease. Check the assets and publish the draft when ready.
- After publication, point learners to **Releases → Assets → Srpski…x64-setup.exe**. The installer uses the current user’s account and supports English and Russian.

This beta build has no Windows code-signing certificate. Windows may display an unknown-publisher warning or block the download or launch, depending on device policy. The app uses Microsoft Edge WebView2. On devices that lack it, the installer uses the WebView2 download bootstrapper. [Tauri Windows installers](https://v2.tauri.app/distribute/windows-installer/) · [Windows code signing](https://v2.tauri.app/distribute/sign/windows/)

## Web beta

Set the repository’s Pages source to **GitHub Actions** under **Settings → Pages**. Run **Actions → Web beta → Run workflow** on the default branch. The deployment URL appears in the workflow’s `github-pages` environment. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

The web build supports a repository subpath. Keep the published origin and path stable for returning learners. Progress stays in that origin’s browser storage. Desktop and web both support JSON backups for moving data across devices.

## macOS

The Apple Silicon beta archive `Srpski_0.1.0_macos_arm64.zip` is built from the local `Srpski.app` bundle. Add it to the draft release’s **Assets** alongside the Windows setup executable. To create the archive from the repository root after a desktop build, run:

```sh
ditto -c -k --sequesterRsrc --keepParent \
  target/release/bundle/macos/Srpski.app \
  target/release/bundle/macos/Srpski_0.1.0_macos_arm64.zip
```

The app uses a local ad-hoc signature. Gatekeeper may block the downloaded beta. Distribution with Developer ID signing and Apple notarization remains open. [Platform verification](PLATFORM_SUPPORT.md) · [Apple Gatekeeper](https://support.apple.com/en-us/102445)
