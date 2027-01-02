# paseo-positron-cli native AOT distribution

These native packages contain the Paseo CLI, daemon and terminal/speech
worker entry points compiled to native code with Bun. They need no separate
Node or Bun installation for those processes. Agent tools remain separate
installations. Native dependencies and runtime assets must stay beside the
executable; copy the entire directory.

## Download and verify

For Linux x64, download the archive and checksum from the current release.
Run these commands in the directory where you want to unpack the package:

```sh
set -- paseo-positron-cli-*-linux-x64-aot.tar.gz
archive="$1"
sha256sum -c "$archive.sha256" &&
tar -xzf "$archive" &&
./paseo-positron/paseo-positron-cli --version
```

Download the matching files from [Positron releases](https://github.com/Eldcerust/paseo-positron/releases).

## Install for your user

From the directory containing the extracted `paseo-positron/` folder:

```sh
mkdir -p "$HOME/.local/bin"
install_dir=$(mktemp -d "$HOME/.local/bin/paseo-positron-cli-0.19.2-aot.XXXXXX")
cp -a paseo-positron/. "$install_dir/"
ln -sfn "$install_dir/paseo-positron-cli" "$HOME/.local/bin/paseo-positron-cli"
export PATH="$HOME/.local/bin:$PATH"
paseo-positron-cli --help
```

Add `~/.local/bin` to your shell's PATH permanently if it is not there already.
`build-info.json` records the compiler revision, source commit and build mode.
`LICENSE` and dependency notices are included.

## Run and update

Use an explicit, separate home while evaluating the AOT build:

```sh
paseo-positron-cli daemon start --home "$HOME/.paseo-positron"
paseo-positron-cli --home "$HOME/.paseo-positron" ls --json
paseo-positron-cli daemon stop --home "$HOME/.paseo-positron"
```

To update, stop the daemon, verify/extract the new archive, then repeat the
installation commands to create a fresh installation directory and switch the
symlink. Start the daemon with the same home. To preserve terminals during a
restart, add `--keep-terminals` to the stop command. Keep older installation
directories while their processes are still running.

To uninstall, stop the daemon first, remove `~/.local/bin/paseo-positron-cli`, and remove
only the installation directories matching `~/.local/bin/paseo-positron-cli-*-aot.*` you no longer
need. Your Paseo home contains configuration and history; keep it unless you
intend to delete that data.

## Scope

The executable is native AOT with `--trim` enabled and no JIT. Dynamic plugins, external agent
scripts, generated JavaScript and code loaded from disk use Bun's interpreter
through `--aot-allow-code-from-disk`; they are not claimed to be native AOT.
The included application entry points and their static dependency graph are
compiled ahead of time. The build currently uses upstream's emitted JavaScript
for that graph, rather than compiling directly from TypeScript source.

Bun AOT is experimental. Linux CLI/daemon, built-in plugin loading, PTY I/O and
terminal retention are covered by the release smoke test. Voice inference,
authenticated agent sessions, mobile and other operating systems are
not validated. This archive includes the production web UI. Enable it with
`paseo-positron-cli daemon config set features.webUi.enabled true --home "$HOME/.paseo-positron"`,
then restart that daemon and open its HTTP address. A separate Electron desktop
installer is not included.
