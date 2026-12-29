# Paseo mobile shell

This Tauri app embeds the Expo web export from the sibling packages/app workspace. Run npm ci --ignore-scripts at the repository root and npm ci in mobile-shell. Run npm run ios from mobile-shell with the Linux cross toolchain installed.

The iOS scripts expect Swift 6.4.4, its resource and library directories, and the iPhoneOS26.5 SDK under ios-toolchain as described in ios-toolchain/env. Local SDK compatibility adjustments may be needed. Clone https://github.com/Brendonovich/swift-rs.git at 207e4bfe5d36fdd0cc08f28d1849ff94ac7e24b8 into swift-rs. Install the aarch64-apple-ios Rust target, Clang, ld64.lld, ldid, ImageMagick and Python. The generated IPA requires signing for both the app and its widget extension.

Keep the same signing identity and bundle identifier for upgrades. Automatic Live Activity updates depend on the app receiving data. The IPA does not include a background push provider.

## Android

Use JDK 17, Gradle wrapper 9.7.0, SDK platform 36, Android build tools 35 and 36, platform-tools and NDK 27.3.13750724. Set JAVA_HOME, ANDROID_HOME and NDK_HOME, put the JDK and Android build tools on PATH, then install the Rust aarch64-linux-android and x86_64-linux-android targets. Run `npm run android` from mobile-shell to export the shared app and sign separate ARM64 and x86-64 APKs. Do not regenerate the checked-in Android project.

The local signing script creates a private key and password in `~/.local/share/paseo-mobile-signing` on first use. Back up that directory privately. Future upgrades must use the same signing key. To use another location set PASEO_KEY_DIR. The Android app allows cleartext connections for local Paseo daemons.

## Link checks

Run `node interaction-test.mjs` with Chromium installed. To test the Android system clipboard on a disposable 1080×2340 Android 14 emulator at 440 dpi, install the signed APK, set ANDROID_SERIAL to the emulator serial, then run `bash test-android`. The separate test package requires the same signing key. It opens a local link fixture inside the app and replaces the emulator clipboard. It is not shipped with the app.

## Resource checks

Run `cargo test --manifest-path cache-tests/Cargo.toml` from mobile-shell to check unchanged plugin and preference syncs. On Linux the disk test also checks write calls by the test thread.

Set ANDROID_SERIAL to an isolated Android emulator running a single WebView renderer. Run `bash profile-android 30` to launch the installed app, allow eight seconds to settle, then sample app and renderer CPU ticks, proportional memory (KiB) and app frame counts. Divide the combined change in CPU ticks by CLK_TCK and elapsed seconds to get the fraction of one CPU core. Frame counts do not measure GPU load. Record the screen and connection state with each result.
