# PORT-131 verification · 2 January 2027

All five ports are on by default in the working tree based on `a74513202`. The application ships one Rust WebAssembly payload. The native Tauri shells were compiled separately for each target. The mobile shell uses the web app. Transcript indexing remains a server operation, even though the diagnostic probe calls its kernel on mobile.

Local test packages, launch screenshots, the desktop probe, selected logs and SHA-256 checksums are in `dist/port131/`. No release was published. These packages are for isolated tests. Keep the desktop runtime files together. Both iOS variants need signing before device installation. The Android signing key is disposable and cannot update an installation signed with a different key.

| Target | Build and execution | Result and limits |
| --- | --- | --- |
| Android ARM64 | 0.1.15 build 1023, test-signed APK. Android 14 API 34 emulator with WebView 113. | APK integrity and v2/v3 signatures passed. App launched. Instrumentation ran all six Rust functions in the app WebView and passed four clipboard routes. No physical device test. |
| iOS ARM64 | 0.1.15 build 29. Unsigned device IPAs with and without the Runs widget. Separate ARM64 simulator build from the same web export. | Both archives passed the release verifier. The simulator reached the welcome screen. The six checks ran in simulator Safari WebKit. Widget behavior and signed device execution remain untested. |
| Windows x64 | 0.23.3 MSVC target via cargo-xwin. Unsigned Bun standalone CLI. Wine in an emulated amd64 container. | Shell and CLI reported the expected version. The CLI passed all six checks and started the UI host. No native Windows session, WebView2 GUI or ConPTY session was tested. |
| Linux x64 | 0.23.3 GNU target, Bun native AOT CLI. Emulated linux/amd64 container with matching glibc and WebKitGTK libraries for the shell. | Shell and CLI reported the expected version. The relocated CLI passed all six checks and started the UI host. No graphical desktop session was tested. |
| macOS Apple Silicon | 0.23.3 arm64, native AOT CLI and ad hoc signed app. | Deep signature verification, shell and CLI versions, all six checks and local UI host passed. Fetched HTML and verified the served web bundle contains the loader. No notarization or live daemon session. |

## What the checks cover

[platform-smoke.ts](platform-smoke.ts) requires usable Rust results for the transcript byte range, fuzzy match, compact path, mixed line endings, shaping and cached width. It checks Unicode fallback and two search integrations. The desktop probe in `checks/verify.mjs` loads the packaged protocol files relative to the running CLI. Run the packaged CLI with the absolute path to that script as its first argument. Use a freshly extracted directory. Bun AOT disallowed disk imports of compiled files at the original Linux build location, `/work/paseo-positron`. The same files passed at a new path.

[compare.mts](compare.mts) matched 6,107 outputs in each of Bun and Node, including trap recovery. Cargo passed three tests. The six focused Vitest files passed 243 tests with four skipped. [Four loader tests](../../packages/protocol/src/positron-rust.test.ts) passed for opt-out, pending compilation, blocked compilation and unavailable Wasm. App typechecking passed with the full dependencies in the isolated build tree. Rust formatting, payload regeneration checks and focused lint passed.

The local package folder includes the matching test APK in `checks/android-instrumentation.apk`. It replaces the clipboard during testing. To repeat with a new build, build the protocol workspace, install the APK on an isolated emulator and follow [mobile-shell setup](../../mobile-shell/README.md). Use the same test key to sign the instrumentation APK. From `mobile-shell` run `PASEO_TEST_RUST=1 bash test-android`. The optional script goes only into the instrumentation package. The link fixture uses fixed touch coordinates. A 320-pixel display missed the tap at x=410. Rerunning at 1080×2220 and 420 dpi passed all routes.

## Findings and remaining checks

- Android Chromium rejected synchronous compilation of this module on the main thread. The browser now compiles asynchronously and uses TypeScript until ready. Both mobile web exports contained the corrected loader.
- Desktop staging used a restricted dependency scan to avoid temporary toolchain directories. Each archive includes the generated module. The Windows native AOT compiler under Wine could not resolve workspace packages. The standalone build resolves the external node-pty package from the on-disk executable with `createRequire(process.execPath)` in the staged terminal and worker files. This local packaging adaptation leaves the standard native Windows build script unchanged.
- At the Android welcome screen, app and renderer combined proportional set size went from 205,885 to 205,804 KiB in 30 idle seconds. The sample contained no new frames. Before the reset, the emulator reported 17 janky frames out of 30. This sample cannot attribute launch jank or memory use to Rust. See [the paired workload measurements](README.md#measurements-and-limits) for CPU and peak RSS comparisons.
- Before production distribution, run signed mobile builds on physical devices and exercise full native desktop sessions, including a connected history search, terminal creation and diff rendering. The smoke checks covered startup and the shared algorithms. They do not measure sustained device memory or interactive latency.
