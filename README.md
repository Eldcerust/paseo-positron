<p align="center">
  <img src="packages/website/public/logo.svg" width="64" height="64" alt="Paseo logo">
</p>

<h1 align="center">Paseo Positron</h1>

<p align="center">
  An independent Bun AOT, ElysiaJS, and Tauri v2 desktop and mobile port of
  <a href="https://github.com/getpaseo/paseo">Paseo</a> for running and monitoring AI coding agents.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="Apache-2.0 License"></a>
  <a href="https://github.com/getpaseo/paseo"><img src="https://img.shields.io/badge/upstream-getpaseo%2Fpaseo-555?style=flat&logo=github" alt="Upstream Paseo"></a>
  <a href="https://github.com/maci0/paseo-bun"><img src="https://img.shields.io/badge/based%20on-maci0%2Fpaseo--bun-555?style=flat&logo=github" alt="paseo-bun"></a>
</p>

---

> **Notice:** Paseo Positron is an unofficial, independent fork maintained by [Eldcerust](https://github.com/Eldcerust). It is not affiliated with or endorsed by the upstream Paseo project. For the official app, releases, and sponsors, visit [getpaseo/paseo](https://github.com/getpaseo/paseo) (original README preserved in [README.upstream.md](README.upstream.md)).

## Overview

Paseo Positron keeps Paseo's multi-provider agent workflow—parallel worktrees, editor, diffs, terminals, pull requests, voice control, plugins, CLI, and TypeScript SDK—while replacing the Electron desktop stack and Express HTTP router with a native Bun AOT, ElysiaJS, and Tauri v2 runtime.

It integrates upstream Paseo baseline [`852df24f13`](https://github.com/getpaseo/paseo/tree/852df24f1313a30c5b1df462e2ddb06a012b0510) along with the Bun/Tauri work pioneered in [`maci0/paseo`](https://github.com/maci0/paseo) and [`maci0/paseo-bun`](https://github.com/maci0/paseo-bun).

## What Changes from Upstream Paseo

| Area | Upstream Paseo | Paseo Positron |
| --- | --- | --- |
| Desktop shell | Electron `BrowserWindow` with bundled Chromium | [Tauri v2](packages/desktop-bun/src-tauri/src/main.rs) window using the system webview |
| Local daemon launch | Electron spawns a Node.js entry point (`ELECTRON_RUN_AS_NODE`) | Packaged [Bun AOT UI host](packages/desktop-bun/src/ui-host-entry.js) manages the daemon and serves the UI |
| Desktop HTTP routing | `paseo://app/…` custom protocol handler | [ElysiaJS](packages/desktop-bun/src/ui-host.js) on `127.0.0.1` with byte-preserving `/api/*` proxying |
| Daemon HTTP routing | Express | [ElysiaJS router](packages/server/src/server/http-router.ts) preserving Node streams, backpressure, and error semantics |
| Mobile shell | Expo native app | [Tauri v2 mobile shell](mobile-shell) embedding the shared web UI and bundled Tools plugin clients |
| Large timeline hydration | Linear scan/copy per tool update | Indexed hydration buffer (see [docs/bun-desktop.md](docs/bun-desktop.md#included-ui-performance-patch)) |

### Architecture at a Glance

- **Desktop:** The Tauri v2 Rust shell launches the sibling Bun AOT executable in `ui-host` mode, waits for its ready signal, and opens the loopback URL in the system webview. ElysiaJS handles local routes (`/__paseo_ui/health`, `/__paseo_ui/clipboard`, `/__paseo_ui/update`), forwards `/api/*` without re-serializing JSON bodies, and falls back to static web assets.
- **Live streaming:** The UI host relays text and binary `/ws` frames bidirectionally between the webview and daemon over Bun WebSockets. The daemon itself still uses the `ws` library ([`websocket-server.ts`](packages/server/src/server/websocket-server.ts)); migrating the daemon WebSocket server to native Bun WebSockets remains a separate benchmark/proposal.
- **Trade-offs:** Shipping the system webview removes bundled Chromium from desktop packages, but WebKit/WebView2 behavior varies by OS (for example, Linux WebKitGTK rendering workarounds live in [`renderer.rs`](packages/desktop-bun/src-tauri/src/renderer.rs)). Dynamic plugins and external scripts remain interpreted via Bun (`--aot-allow-code-from-disk`).

## Build Targets

Use `bun run build:target --list` to list targets and `bun run build:target <target>` to build one. Outputs and SHA-256 checksums are written to `dist/`.

| Target | Build Host & Requirements | Output |
| --- | --- | --- |
| `macos-arm64` | Apple Silicon Mac with Xcode | `darwin-arm64` desktop archive |
| `windows-x64` | Windows x64 with MSVC and WebView2 | `win32-x64` desktop archive |
| `linux-x64-cachyos` | Linux x64 (CachyOS) with `base-devel`, GTK 3, WebKitGTK 4.1, and `librsvg` | `linux-x64` desktop archive |
| `ios-arm64` | macOS with Xcode, Python 3, `ldid`, ImageMagick, Rust `aarch64-apple-ios` (or Linux cross-toolchain per [mobile-shell/README.md](mobile-shell/README.md)) | Device IPA (iOS 18+) |
| `android-arm64` | JDK, Android SDK/NDK, Rust `aarch64-linux-android` | Signed `arm64-v8a` APK |

Native Bun AOT builds run on the target OS (no AOT cross-compilation).

## Getting Started (From Source)

### Prerequisites

- Node.js `>=22.16.0` and npm
- An AOT-capable Bun build supporting `bun compile` (see [docs/bun.md](docs/bun.md))
- Rust and Tauri v2 platform prerequisites (GTK 3 / WebKitGTK 4.1 on Linux, Xcode on macOS, MSVC + WebView2 on Windows)
- At least one supported agent CLI (Claude Code, Codex, Copilot, OpenCode, Pi, Antigravity, Muse Code, etc.)

### Desktop (Bun AOT + ElysiaJS + Tauri v2)

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run postinstall
bun test packages/desktop-bun/src/ui-host.test.ts
bun run build:desktop:bun
bun run test:bun
```

### Standalone CLI & Daemon (Bun AOT)

```bash
bun run build:bun
bun run test:bun
```

Use an isolated `PASEO_HOME` when testing so you do not interfere with an active daemon on port `6767`:

```bash
paseo-positron-cli daemon start --home "$HOME/.paseo-positron"
paseo-positron-cli --home "$HOME/.paseo-positron" ls --json
paseo-positron-cli daemon stop --home "$HOME/.paseo-positron"
```

### Mobile (iOS & Android)

See [mobile-shell/README.md](mobile-shell/README.md) for toolchain versions, signing keys, and build commands (`npm run ios` / `npm run android` from `mobile-shell/`).

## Documentation

- [Desktop runtime, updates & compatibility](docs/bun-desktop.md)
- [Building the native Bun AOT CLI & daemon](docs/bun.md)
- [Installing & running the standalone AOT distribution](docs/bun-dist.md)
- [Positron upstream sync & mobile release checklist](docs/positron-sync.md)
- [Mobile shell build & profiling](mobile-shell/README.md)
- [Bundled mobile Tools plugin clients](mobile-shell/tools-clients/README.md)
- [Original upstream Paseo README](README.upstream.md) (translations: [中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md))
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Credits & Attribution

Paseo Positron builds directly on the work of the following projects and authors:

| Project / Component | Author(s) | License | Role |
| --- | --- | --- | --- |
| [Paseo](https://github.com/getpaseo/paseo) | [Mohamed Boudra](https://github.com/moboudra) & [contributors](https://github.com/getpaseo/paseo/graphs/contributors) | Apache-2.0 | Original application, daemon, protocol, app UI, CLI, and SDK |
| [paseo-bun](https://github.com/maci0/paseo-bun) / [maci0/paseo](https://github.com/maci0/paseo) | [Marcel Wysocki (`maci0`)](https://github.com/maci0) & contributors | Apache-2.0 | Bun AOT, ElysiaJS UI host, Tauri v2 desktop port, and hydration patch |
| [dsh-bun](https://github.com/evinelias/dsh-bun) | [evinelias](https://github.com/evinelias) / [maci0](https://github.com/maci0/dsh-bun) | MIT | Runtime-assets packaging layout and `node-pty` EAGAIN adapter |
| [Paseo Positron](https://github.com/Eldcerust/paseo-positron) | [Eldcerust](https://github.com/Eldcerust) & contributors | Apache-2.0 | Fork maintenance, ElysiaJS daemon router, mobile shell, and releases |

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

- Copyright (c) 2025-present Mohamed Boudra (original Paseo)
- Portions Copyright (c) Marcel Wysocki (`maci0`) and `paseo-bun` contributors
- Portions Copyright (c) 2026-present Eldcerust and Paseo Positron contributors

Full attribution and modification notices are in [NOTICE](NOTICE). Third-party dependencies and bundled components remain under their respective licenses.
