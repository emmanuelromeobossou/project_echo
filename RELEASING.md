# Releasing Echo

End-to-end release pipeline: tag → GitHub Actions matrix build → published assets on the public mirror repo → `useLatestRelease` composable wires the download page.

## 1. One-time setup

### 1.1 Public mirror repo (Option A)

Create an empty public repo, e.g. `echo-releases`, on the same GitHub account that owns the private source repo. It stores only release assets (no code). Nothing else needs to be pushed to it — electron-builder creates the releases automatically.

### 1.2 Personal access token

Create a fine-grained PAT with:

- Repository access: the `echo-releases` repo
- Permissions: **Contents: Read and write** (needed to create/upload releases)

Then on the private source repo: **Settings → Secrets and variables → Actions → New repository secret**

- Name: `RELEASE_REPO_TOKEN`
- Value: the PAT from above

The default `GITHUB_TOKEN` cannot write to a different repo, hence the PAT.

### 1.3 Wire the publish config

In `desktop/package.json`, replace `CHANGE_ME_GITHUB_OWNER` with the GitHub handle / org that owns `echo-releases`:

```json
"publish": {
  "provider": "github",
  "owner": "your-github-handle",
  "repo": "echo-releases"
}
```

### 1.4 Wire the web download page

Copy `web/.env.example` → `web/.env` and set:

```
VITE_RELEASE_OWNER=your-github-handle
VITE_RELEASE_REPO=echo-releases
```

Rebuild the site (`npm run build` in `web/`) and redeploy.

## 2. Cutting a release

From the `main` branch of the private repo:

```bash
# Bump the version in desktop/package.json
npm version --prefix desktop 0.2.0

# Tag and push
git tag v0.2.0
git push origin v0.2.0
```

The `release` workflow triggers on `v*` tags and runs three parallel jobs (macOS universal DMG + ZIP, Windows NSIS + portable, Linux AppImage + deb). Each job invokes `electron-builder --publish always`, which creates (or appends to) a release on `echo-releases` named after the tag.

Once all three matrix jobs succeed, open the release on `echo-releases` and toggle it from **draft** → **published** (if electron-builder left it as a draft). The `latest` GitHub API endpoint only returns published, non-prerelease releases, so the download page won't pick it up otherwise.

### Manual trigger

Go to **Actions → release → Run workflow** on the private repo. Set `dry_run=true` to build without publishing (artifacts are uploaded to the workflow run for inspection).

## 3. Unsigned installers — what users will see

Apple charges $99/year for a Developer ID certificate and notarization. Microsoft charges ~$400/year for an EV code-signing certificate. We skip both. The trade-off is visible at first launch:

### macOS

Gatekeeper blocks the unsigned `.app` on first open. Users see:
> "Echo" cannot be opened because the developer cannot be verified.

**Workaround (document it on the download page):**

```bash
xattr -cr /Applications/Echo.app
```

Then launch normally. Right-click → Open also works (shows the same warning but offers an Open button).

The build still turns on **Hardened Runtime** via `hardenedRuntime: true` — the runtime protections don't require a signed identity. `identity: null` tells electron-builder not to try discovering a certificate on the runner. `CSC_IDENTITY_AUTO_DISCOVERY=false` in the workflow pins this at the env level.

If you ever pay the $99, switch `identity: null` → `"Developer ID Application: Your Name (TEAMID)"`, add the `notarize` block, and re-run.

### Windows

SmartScreen shows "Windows protected your PC" on the NSIS installer. Users click **More info → Run anyway**. Reputation accrues over time as more users install successfully, and the warning disappears after a few hundred installs.

### Linux

AppImage: download, `chmod +x Echo-*.AppImage`, run. No signing infrastructure expected.
`.deb`: `sudo dpkg -i Echo_*.deb`. Users on systems without `libfuse2` need `sudo apt install libfuse2` for the AppImage.

## 4. Binary hardening (no-cost)

Already configured in `desktop/package.json` → `build.electronFuses`:

- `runAsNode: false` — disables `ELECTRON_RUN_AS_NODE`, preventing the binary from being reused as a stock Node.js interpreter.
- `enableNodeCliInspectArguments: false` — blocks `--inspect`/`--inspect-brk` injection.
- `enableNodeOptionsEnvironmentVariable: false` — ignores `NODE_OPTIONS`, preventing arbitrary module preloads.
- `enableEmbeddedAsarIntegrityValidation: true` + `onlyLoadAppFromAsar: true` — refuses to run if the ASAR has been tampered with or if someone tries to bypass the ASAR by pointing at a loose `app/` directory.
- `enableCookieEncryption: true` — the Electron cookie store is encrypted with the OS keychain.

And in the renderer process (`desktop/src/main/index.js`):

- `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` — standard Electron hardening trio.
- `devTools: !app.isPackaged` — DevTools fully compiled out of release builds.
- A `devtools-opened` handler force-closes DevTools in packaged builds, even if launched through a debugger attach.
- `setWindowOpenHandler` / `will-navigate` — every external link is routed to the system browser; no in-app navigation.
- CSP as a response header, not just a meta tag (meta can be bypassed by injected markup).
- `setPermissionRequestHandler` denies every permission by default (geolocation, notifications, camera, mic…).

## 5. What is NOT protected

Reverse engineering an Electron app is fundamentally possible — the JavaScript lives inside the ASAR and can be extracted with `npx asar extract`. Integrity validation stops **tampering**, not **reading**. If the source needs to be hidden, the right answer is to move the secret logic to the backend, not to obfuscate the renderer bundle.

Certificate pinning is NOT enabled — the current backend uses `nip.io` with Let's Encrypt certificates that rotate every 60 days. Pinning would break every renewal. Revisit if/when the backend gets a long-lived certificate on a stable domain.

## 6. Checklist before tagging

- `desktop/package.json` → `version` bumped
- `web/.env` → `VITE_RELEASE_OWNER` is set on the web host (Vercel/Netlify/etc.)
- The `RELEASE_REPO_TOKEN` secret still has write access to `echo-releases`
- `CHANGELOG` / release notes drafted (electron-builder auto-generates a minimal body, but a curated description helps)
- Tag pushed: `git push origin v<version>`
- Matrix build green on all three OSes
- Release flipped from draft to published on `echo-releases`
- Smoke test: DMG opens on macOS with the `xattr` workaround; `.exe` installs on Windows; `.AppImage` runs on Ubuntu
