#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
base="$HOME/.local/share/paseo-bun-daily"
state="$HOME/.local/state/paseo-bun-daily"
units="$HOME/.config/systemd/user"
for tool in git gh python3 systemd-creds bwrap wine wineserver wineboot x86_64-w64-mingw32-gcc x86_64-w64-mingw32-windres systemctl chromium curl pkg-config; do
  command -v "$tool" >/dev/null
done
test -x "$HOME/.rustup/toolchains/stable-x86_64-unknown-linux-gnu/bin/cargo"
test -d "$HOME/.rustup/toolchains/stable-x86_64-unknown-linux-gnu/lib/rustlib/x86_64-pc-windows-gnu/lib"
test -r "$HOME/paseo-plugins/pill-hub/client/tool-strip.tsx"
test -r "$HOME/paseo-plugins/pill-hub/client/strip.ts"
pkg-config --exists gtk+-3.0 webkit2gtk-4.1 openssl
install -d -m 700 "$base" "$state"
mkdir -p "$units"
install -m 600 runner.py windows.py publish_local.py sandbox.py merge.py telegram_notify.py tools.json build.sh verify.sh README.md "$base/"
git rev-parse --show-toplevel > "$base/checkout"
chmod 600 "$base/checkout"
install -m 644 paseo-bun-daily.{service,timer} "$units/"
systemctl --user daemon-reload
systemctl --user enable --now paseo-bun-daily.timer
systemctl --user list-timers --all paseo-bun-daily.timer
