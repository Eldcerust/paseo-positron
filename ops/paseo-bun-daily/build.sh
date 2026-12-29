#!/bin/bash
set -euo pipefail
case "$1" in
  prepare)
    node --version
    npm --version
    bun --revision
    cargo --version
    pkg-config --exists webkit2gtk-4.1 gtk+-3.0 openssl
    npm ci --ignore-scripts --prefer-offline --no-audit --no-fund
    for manifest in packages/desktop-bun/src-tauri mobile-shell/cache-tests; do
      cargo fetch --locked --target x86_64-unknown-linux-gnu --manifest-path "$manifest/Cargo.toml"
    done
    ;;
  build)
    npm run postinstall
    bun run build:desktop:bun
    ;;
  verify) bash /runner/verify.sh ;;
  windows-prepare|windows-build) python3 -B /runner/windows.py "$1" ;;
  *) exit 2 ;;
esac
