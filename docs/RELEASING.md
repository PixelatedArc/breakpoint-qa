# Releasing a new version

## 1. Prepare

1. Run `npm test`. All checks must pass.
2. Update `version` in `package.json` (for example `1.0.1`).
3. Add a section to `CHANGELOG.md`.
4. Commit.

## 2. Build

Push a tag that matches the version:

```
git tag v1.0.1
git push origin v1.0.1
```

The **Release** workflow (`.github/workflows/release.yml`) runs the tests, then builds:

- Windows: `Breakpoint-QA-Setup-1.0.1.exe` (NSIS installer, per-user, can change the install folder)
- macOS: `.dmg` for Apple silicon and Intel
- Linux: `.AppImage`

It attaches them to a **draft** GitHub Release. Open the Releases page, check the files, write the notes, and click **Publish**.

To build only Windows on your own PC: `npm run dist:win` (the output goes to `dist/`).

## 3. Automatic updates

The installed app checks GitHub Releases for a newer version (Settings > App > Automatic updates). The update is downloaded in the background, and the sidebar shows "Restart to update".

**Automatic updates are off by default** (`app.autoUpdate` in `engine/settings.js`) because the repository is private. **Updates need releases that anyone can download.** While the repository is private, its releases are private too, so installed apps can't see new versions. They keep working; they just don't update themselves. Options when you're ready:

- Make the repository public, or
- Keep the source private and publish installers to a separate **public** repository that holds releases only: set `"repo"` under `build.publish` in `package.json` to that repository, and give the workflow a token with access to it (`GH_TOKEN` secret).

Never build a GitHub token into the app to read private releases. Anyone with the installer could extract it.

## 4. Code signing (removes the "unknown publisher" warnings)

Unsigned installers work, but Windows SmartScreen and macOS Gatekeeper warn users first.

- **Windows:** buy a code-signing certificate (OV or EV) from a provider such as Sectigo, DigiCert or SSL.com, or use Azure Trusted Signing. Add these repository secrets:
  - `CSC_LINK`: the .pfx file, base64-encoded
  - `CSC_KEY_PASSWORD`: its password
- **macOS:** join the Apple Developer Program ($99/year). Add these secrets:
  - `CSC_LINK` and `CSC_KEY_PASSWORD`: the Developer ID certificate
  - `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID`: for notarisation

The workflow picks the secrets up automatically. Leave them unset to keep building unsigned installers.
