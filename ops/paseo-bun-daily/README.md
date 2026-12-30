# Daily Paseo Bun builds on CachyOS

The local systemd user timer starts at 04:00 Asia/Jakarta. The 05:00 activation retries a missed or failed run. A successful check skips the retry. A lock prevents overlap. The timer can catch up when the machine resumes before 06:00. It does not wake a sleeping machine. The runner reserves the final 30 seconds for cleanup. It leaves installed clients, live profiles and the user's Git checkout alone.

The job checks the private GitHub main branch and the newest numbered maci0/paseo branch ending in `-bun` or `-tp`. With equal numeric versions it prefers `-bun`. Only changes on the remote branches trigger a build. Uncommitted work and local commits that have not been pushed stay private to the checkout.

## What runs

1. Merge in a disposable clone. The runner borrows existing Git objects when available. Every Git conflict stops the run before building, pushing or publishing. Git rerere is disabled. The runner aligns desktop version metadata only after a clean merge. Read the journal for the affected files. A manual resolution pushed to the private main branch becomes the next build input.
2. Create a shallow build checkout. Download and verify the pinned Linux x64 Node, npm and Bun archives. Copy only the Pill Hub test fixture from the installed plugin. Bubblewrap isolates the build from the home directory. Dependency preparation can access the network. Compilation and tests use a separate network namespace with loopback.
3. Compile the native Bun AOT engine, Elysia host, Expo web UI and Tauri v2 desktop. Run app type checking, Bun host tests, pairing tests, Chromium regression tests, simulated mobile checks, Rust cache tests and the packaged daemon, CLI, plugin and terminal smoke test.
4. Keep the verified Linux archives and remove the Linux build directory. From the same commit and traced application files, stage the Windows runtime packages pinned in the npm lockfile. Cross-compile the unsigned Tauri launcher with Rust and MinGW. Prebundle the Windows JS graph, then compile it to native AOT with Windows Bun under Wine. Use a disposable Wine prefix to check versions, web assets, Elysia, daemon startup and the plugin lifecycle. Native Windows WebView2 and ConPTY still need Windows testing.
5. Verify commit metadata, runtime, target architecture and checksums for both platforms. Recheck the fork and its base commit, then push a fast-forward update. Publish the Linux and Windows x64 desktop and CLI tarballs with four SHA-256 files as a private GitHub prerelease under `bun-daily-v<version>-<commit>`. Compare uploaded digests before publishing. The stable release stays unchanged. A failed upload can resume from the draft on a later run.
6. Remove the checkout, build tools, temporary profiles, generated assets and compiler output on success or failure. The runner recovers abandoned work on its next start. It keeps the download caches under `~/.cache/paseo-bun-daily`, small JSON records in `~/.local/state/paseo-bun-daily` and the systemd journal. Resource limits are in the service file.

## Telegram alerts

Telegram displays the status and project in a bold heading above aligned rows, following the Docker event alerts on the Diun host. Times are UTC. The release link sits below the rows so it stays tappable. The notifier escapes dynamic text before using Telegram HTML.

Build messages get up to three delivery attempts, with waits of two and eight seconds after unsuccessful requests. A confirmed response stops retries. An ambiguous timeout can produce a duplicate. Invalid local credentials skip retries, and Telegram outages leave build results intact.

Daily release jobs send a Telegram alert when a build starts, when publication succeeds and when a build fails. Success includes the private release link. Failure identifies the last step and exception type. Unchanged checks stay quiet. Delivery errors are logged without blocking the build.

Only scheduled runs send conflict alerts. Each alert includes the machine, fork, upstream branch, abbreviated commits, conflict count and up to ten paths. The full list and delivery status appear in `status.json`. File contents stay local. After Telegram confirms delivery, `notified.json` suppresses repeats for the same pair of commits. Failed delivery leaves the run blocked and eligible for retry at the next scheduled check. Preview and verification runs never send alerts.

The host reads `~/.config/paseo-bun-daily/telegram.cred` only when an alert is needed. Supply JSON with `token`, `chat_id` and optional `message_thread_id` through a private pipe to `systemd-creds encrypt --user --name=paseo-bun-telegram - ~/.config/paseo-bun-daily/telegram.cred`. Use a private directory (0700) and file (0600). Keep the credential outside the checkout and runner directory. Refresh the encrypted copy when the bot token or destination changes. A missing credential still blocks a conflicting merge.

## Operation

Run `./install.sh` from this directory to install or refresh the trusted runner on this machine. It copies reviewed scripts to `~/.local/share/paseo-bun-daily`. Merging upstream never automatically replaces the host-side runner. The first check without a saved baseline builds the current fork. A recorded installation baseline skips previously verified revisions.

The host needs Python 3.14, Git with a working GitHub credential helper, GitHub CLI with write access to the private fork, curl, Bubblewrap, Chromium, pkg-config, the native Linux Tauri prerequisites, Wine, x86_64 MinGW GCC and windres, stable Rust under rustup with the x86_64-pc-windows-gnu target, the local Pill Hub fixture and enough free space in /tmp. The systemd user manager needs to be running. User lingering permits logged-out runs.

The installer registers this checkout for manual builds. Running `bun run build:desktop:bun` from a clean Linux x64 main checkout matching private main runs the packaged CLI smoke tests, builds and checks Windows, then publishes both platforms through the same uploader. Set `PASEO_BUN_LOCAL_ONLY=1` for a local Linux build without publication. The scheduled job runs its own isolated checks and releases only after both platforms pass.

| Purpose | Command |
| --- | --- |
| Inspect the next run | `systemctl --user list-timers paseo-bun-daily.timer` |
| Inspect the last result | `cat ~/.local/state/paseo-bun-daily/status.json` |
| Inspect the logs | `journalctl --user -u paseo-bun-daily.service -n 100 --no-pager` |
| Preview a merge without publishing | `python3 -B ~/.local/share/paseo-bun-daily/runner.py check` |
| Force an isolated build and test without publishing | `python3 -B ~/.local/share/paseo-bun-daily/runner.py verify` |
| Test the runner using local repositories | `python3 -B test_daily.py` |
| Disable scheduling | `systemctl --user disable --now paseo-bun-daily.timer` |
