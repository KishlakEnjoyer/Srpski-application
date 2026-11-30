# Beta releases

The first public beta has two delivery paths. GitHub Pages hosts the browser learner. GitHub Releases holds the Windows x64 setup executable. Run the workflows in a connected GitHub repository after settling distribution rights for the project assets.

## Windows x64 installer

The Windows installer workflow builds an NSIS executable on a GitHub-hosted Windows runner. It installs the result for the current user and checks that Srpski opens a window and initializes its local SQLite database. Each successful build uploads the setup executable with `SHA256SUMS.txt` as the `srpski-windows-x64` artifact.

- Use **Actions → Windows installer → Run workflow** to generate an artifact from the current branch.
- Use a tag matching the Tauri version, for example `v0.1.0`, to also create a draft GitHub prerelease. Check the assets and publish the draft when ready.
- After publication, point learners to **Releases → Assets → Srpski…x64-setup.exe**. The installer uses the current user’s account and supports English and Russian.

The GitHub Actions beta build is unsigned. Windows may display an unknown-publisher warning or block launch, depending on device policy. The app uses Microsoft Edge WebView2. On devices that lack it, the installer uses the WebView2 download bootstrapper. [Tauri Windows installers](https://v2.tauri.app/distribute/windows-installer/)

### Sign a Windows release

Obtain a publicly trusted code-signing certificate and follow the issuer's instructions to make its private key available through the Windows current-user personal certificate store. Use a Windows build machine with the [development prerequisites](../README.md#run-locally), PowerShell 7.2 or later, and the Windows SDK. The certificate subject determines the verified publisher shown by Windows. [Tauri Windows code signing](https://v2.tauri.app/distribute/sign/windows/)

Check out the release commit, install its dependencies with `pnpm install --frozen-lockfile`, and run these commands in PowerShell from the repository root. Use the thumbprint for your code-signing certificate and its issuer's RFC 3161 timestamp URL.

```powershell
Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Select-Object Subject, Thumbprint
.\tools\build-signed-windows.ps1 -CertificateThumbprint THUMBPRINT -TimestampUrl "TIMESTAMP_URL"
```

Tauri signs the application, NSIS uninstaller, and NSIS installer during bundling. The script checks the application's and installer's Authenticode signatures, selected certificate, and timestamps. The printed assets directory contains the final installer, its SHA-256 checksum, and the Inter font notice.

On a clean Windows test machine, install the signed build and launch Srpski. In the installer and installed executable properties, check the **Digital Signatures** tab for the expected publisher and a valid signature. Repeat the signature check on `uninstall.exe` in the installation directory. Use the signed installer and its new `SHA256SUMS.txt` in the release draft and update the release notes before publishing. For a previously published release, use a new version and matching tag. [Managing GitHub releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

Artifact Signing is a separate option for eligible publishers who want to automate signing in GitHub Actions. Check Microsoft's Public Trust eligibility before creating an account. A new signed download can still show a SmartScreen reputation warning. [Artifact Signing eligibility](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart#prerequisites) · [SmartScreen reputation](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation)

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
