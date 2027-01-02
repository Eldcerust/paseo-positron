# Positron upstream sync checklist

Use this for every Paseo upstream merge or rebase and before promoting mobile builds. Keep this file in Git. The local wiki is optional. A completed Backlog.md task records one sync only.

## Before merging

- [ ] Open a new Backlog.md task labelled `upstream`. Record the upstream repository, previous and proposed full SHAs, current Positron SHA, and affected platforms. [PORT-1](../backlog/tasks/port-1%20-%20Merge-original-Paseo-into-the-Bun-worktree.md) records the original getpaseo/paseo baseline.
- [ ] Compare the upstream range and the fork changes separately. Review each item below even when Git merges cleanly. Record **retained**, **adapted**, or **covered upstream** with the implementation and test evidence. Retire a patch only after verifying equivalent behavior.
- [ ] Resolve conflicts on a sync branch. Preserve local work and review the resulting diff against pre-sync Positron. Keep this checklist and its links in the agent instructions and PR template.

## Required behavior

| Area | What must survive | Where to check |
| --- | --- | --- |
| iOS keyboard | Batch viewport resize and scroll together. Bound keyboard pan using documentElement.clientHeight. WKWebView reduces innerHeight during focus pan. Test rapid typing in both inline answers and the composer. Check for delayed input and black gaps. | PORT-110 · `mobile-shell/interaction-test.mjs` |
| Chat history | Keep virtual row keys and anchor indexes stable across scroll updates. On compact WebViews open with ten recent rows, extending to whole turns. Keep full local paging and automatic viewport fill. Completed footers should depend only on their response. Verify copy and fork after prepending and editing history. Verify unchanged rows avoid new estimates and edited rows remeasure. | PORT-111 · `agent-stream/strategy-web.test.tsx`, `agent-stream/use-stream-history-window.test.tsx`, `agent-stream/layout.test.ts` |
| Chat on open | Show delivered rows during sync without waiting for upward input. Fill a short chat from cache while a host request is pending. Keep a screen of local history above the latest reply when available. Open tall plugin cards, wait for nearby history after first paint, then jump to the top. Verify the first message stays visible as measured heights replace estimates. | PORT-138, PORT-139 · `strategy-web.browser.test.tsx`, `reading-anchor.test.ts`, `model.test.ts` |
| Workspace and chat scrolling | Keep a buffer around visible rows and skip full measurements during small scrolls. Measure direct chat row siblings without scanning plugin content. Test compact and wide sidebars with 3 × 2 and 30 × 20 workspaces. Reuse content coordinates until resize, reorder or layout. Twenty four-pixel steps should cause zero offscreen cell reads, then remeasure on the next layout frame. Two 360px reversals in 60px steps created 15 new row elements in Desktop 34 at 30 × 20. Expect at most eight, and zero at 3 × 2. Three rows of upward chat movement should mount no new history rows. On Linux check the default hang workaround, optional acceleration and environment override with `scripts/test-webkit-compositing.sh`. | PORT-137 · `viewport-window.browser.test.tsx`, `switch-regression.browser.test.tsx`, `strategy-web.browser.test.tsx` |
| Workspace opening | Prefetch the first eligible agent without sorting the entire workspace. Compact WebViews bypass the native cover. Prepare cold timelines before direct navigation and release the temporary subscription after handoff. Verify first opens, restored layouts and rapid switches. | PORT-113 · `workspace-tabs/agent-visibility.test.ts`, `mobile-panels/switch-cover.browser.test.tsx` |
| Project drawer | Keep the mobile left panel measured between swipes. Closed controls stay hidden and unfocusable. Compare first and repeated left/right swipes with the same large project list, device and build mode. Record frame times or dropped frames before and after. | `packages/app/src/mobile-panels/position-driver.web.tsx`, `presentation.tsx` · `3ba2f92ce` |
| Flaremend on iOS | Both linker paths must emit `LC_RPATH @executable_path/Frameworks`. Keep the packaging check. Build 17 failed before startup when the loader could not resolve `@rpath/FlareKeep.dylib`. Recheck the re-signed IPA and launch it on a device. | `mobile-shell/build-ios-xcode`, `link`, `package.py` · `93c8a24e5` |
| Composer | Render the original plugin contributions above the composer. Tools opens Pill Hub. Test from a focused composer and with the keyboard down. The iOS sheet must measure after keyboard dismissal. Preserve the selected tab, search, ordering, horizontal navigation, keyboard input, scrolling and live Shell Yeah workspace, suggestions and settings. No duplicate pill or substitute menu. | `packages/app/src/panels/agent-tracks.tsx`, `plugins/buttons/view.tsx`, `mobile-shell/pill-gestures.js` · `3774d26b2` |
| Plugin loading | Preserve mobile platform detection, web input and scroll exports, and catalog refresh when the first subscription event stalls. Check reconnect and host switching. | `packages/app/src/plugins/` under `platform.ts`, `react-native/`, `catalog-sync-model.ts` · `cb75e846e` |
| Workspace host plugins | iOS and Android load the workspace host’s catalog and client code. Cold caches start empty. Only reuse matching bundles from that host. Preserve per-host approvals. Never package plugin clients or fabricate missing contributions. Test two hosts with different catalogs, including a tab beyond Links and Run, then remove a plugin and reconnect. | `mobile-shell/src-tauri/src/lib.rs`, `packages/app/src/plugins/catalog-sync-model.ts` · PORT-116 |
| Mobile approval | X defers remaining prompts for this launch. Explicit refusals stay blocked. Changed code requires review. Preserve the one-time mobile batch review across host catalogs. Never auto-approve code. Check the [Build 29 Pill Hub cases](performance/build29/README.md). | `packages/app/src/plugins/execution-approval/` · `fe990683e` |
| Tool history | Open history from a timeline work summary. Check numbered rows, failure and category filters, wrap, font controls and row details. Keep history separate from composer Tools. | `packages/app/src/tool-calls/detail-level/overview/` · history portion of `87b81ebdb` only. Replaying the whole commit restores a discarded menu. |
| Desktop and daemon | Preserve the Bun and Tauri runtime, Elysia UI host, byte-preserving proxy, protocol compatibility and packaged native helpers. Recheck affected macOS, Linux and Windows targets. Record daemon migrations separately from desktop routing. | [Port overview](../README.md), `scripts/build-target.ts`, PORT-2 through PORT-14 |

## Verification and release

Run focused checks from the repository root. Use an isolated daemon for chat tests. Leave the main daemon on port 6767 running.

```sh
(cd packages/app && npx vitest run src/plugins/execution-approval/store.test.ts --bail=1)
(cd packages/app && npx vitest run src/plugins/catalog-sync-model.test.ts --bail=1)
(cd packages/app && npx vitest run src/tool-calls/detail-level/overview/history.browser.test.tsx --bail=1)
(cd packages/app && npm run typecheck)
cargo test --manifest-path mobile-shell/cache-tests/Cargo.toml --lib
```

- [ ] Rebuild the web export from the merged source before packaging either app. See [mobile build instructions](../mobile-shell/README.md). Increment iOS build and Android version code. Preserve upgrade identity and signing keys.
- [ ] On macOS run `python3 mobile-shell/verify-release.py path/to/app.ipa path/to/app.apk` against the final archives. Record the printed iOS build, UUID and hashes. Verify Android signing with `apksigner verify --verbose`. Repeat the IPA check after re-signing if applicable.
- [ ] Test a clean install and an upgrade on **both** mobile platforms with a paired host, the three plugins enabled and a real chat. Reproduce the legacy case by closing the first of three approvals on Build 22. Upgrade without clearing data. Verify the review appears once, clients stay blocked until allowed and explicit refusals persist. On a fresh install close the sheet, relaunch, then allow the three clients.
- [ ] Tap Tools, select Run if needed and capture the composer and open sheet. Check the workspace, input, switches and theme. Leave auto-run preferences untouched. Repeat after reconnect. Record simulator, emulator and physical-device results separately.
- [ ] Attach results and unresolved failures to the sync task. Publish versioned candidates separately. Verify uploaded hashes before changing defaults. Keep the previous default available for rollback. Record any untested cases and hold promotion for missing required checks.

## Maintaining the list

For each future fork fix or optimization, update this file in the same change. Include the symptom, behavior to preserve, source location, originating commit or task, and a reproducible check. For performance work include a baseline and a repeatable measurement. Link the new sync task from its PR and keep failed checks open in Backlog.md.

### Mobile keyboard and performance checks after upstream merges

Preserve Android IME visibility updates in MainActivity and the iOS-only empty attribute selector in ios-interactions.js. With the keyboard open, tap Tools and verify the original Pill Hub opens at full height after dismissal on both platforms. Check inline answers and composer focus independently. Compare [keyboard, row and workspace traces](performance/build27/README.md) before closing PORT-110, PORT-111 or PORT-113.

### macOS runtime upgrades (PORT-120)

Keep the relative runtime/paseo-bun link to paseo-positron-cli before signing. Older daemons spawn their original executable path after an upgrade. Run `python3 scripts/test-macos-runtime-upgrade.py OLD.app NEW.app` with a pre-rename app. A warm terminal worker can hide a missing path, so test both cold and warm upgrades.

### Refined Chat and Better Paseo (PORT-121)

When both plugins are enabled, check which transformer claims a row before investigating bundle loading. The host accepts the first defined result, including an empty list that hides the row. Better Paseo can therefore hide or replace rows before Refined Chat sees them.

On hosts that use Refined Chat for messages and Better Paseo for Tasks, turn off **Better Paseo → General → Enable Better Paseo chat**. This setting applies to every client of that host. Keep both plugins enabled. After an upstream sync, check existing and new conversations, tool cards and the Tasks command. Verify each workspace host separately.

### Desktop and performance checks after an upstream sync

If local project memory is available, start with its upstream patch review before merging. Compare old and new paths across renames and record equivalent upstream changes in the sync task. A clean merge alone cannot confirm behavior.

- **PORT-119**. Keep Tauri window permissions scoped to the main UI origin. Check native macOS traffic lights against the sidebar at two widths. Exercise theme changes, dragging, resizing, maximize and fullscreen on macOS, Linux and Windows. Recheck the overlay inset after Tao or AppKit updates.
- **PORT-111 and PORT-113**. Preserve per-host timeline selector identity on unrelated changes. Refresh on transformer order, lifetime and locale changes. Keep matched plugin inputs immutable and preserve hidden and expanded rows. Compare [projection measurements](performance/timeline-projection/README.md).
- **PORT-122**. Block the first of ten uploads and verify one reader starts. Check cancellation, text and file pastes, local paths, and upload limits before and after reading.
- **PORT-123**. Keep payload memory bounded during sync and recovery. Check v1 manifest bytes, interrupted atomic writes, local edits, symlinks and mode-only conflicts.
- **PORT-124**. Keep the [startup log read limit](performance/daemon-log-tail/README.md), UTF-8 boundaries and original launch error context.
- **PORT-125**. Retain a source budget as well as an entry count. Test exact theme matches, oversized diagrams and replacement dimensions. Compare [memory measurements](performance/memory/README.md) for uploads, skills and Mermaid.
- **PORT-126 through PORT-131**. Keep the five Rust paths and their TypeScript fallbacks together. Verify the generated Wasm payload, compare the two implementations in Bun and Node, and test asynchronous WebView startup. Check the packaged module on every target before publishing. See [Rust checks](../rust/positron/README.md) and [platform results](../rust/positron/PLATFORMS.md).
