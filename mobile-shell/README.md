# Paseo mobile shell

This Tauri app embeds the Expo web export from the sibling packages/app workspace. Run npm ci --ignore-scripts at the repository root and npm ci in mobile-shell. Run npm run ios from mobile-shell with the Linux cross toolchain installed.

The iOS scripts expect Swift 6.4.4, its resource and library directories, and the iPhoneOS26.5 SDK under ios-toolchain as described in ios-toolchain/env. Local SDK compatibility adjustments may be needed. Clone https://github.com/Brendonovich/swift-rs.git at 207e4bfe5d36fdd0cc08f28d1849ff94ac7e24b8 into swift-rs. Install the aarch64-apple-ios Rust target, Clang, ld64.lld, ldid, ImageMagick and Python. The generated IPA requires signing for both the app and its widget extension.

Keep the same signing identity and bundle identifier for upgrades. Automatic Live Activity updates depend on the app receiving data. The IPA does not include a background push provider.
