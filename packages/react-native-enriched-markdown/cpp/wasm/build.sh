#!/usr/bin/env bash
# Compile md4c + the WASM wrapper to a single self-contained JS file.
#
# Prerequisites: Node with workspace dependencies and Emscripten (tested with 4.0.23).
#   brew install emscripten    # macOS
#   # or follow https://emscripten.org/docs/getting_started/downloads.html
#
# Usage:
#   bash packages/react-native-enriched-markdown/cpp/wasm/build.sh
#
# Output:
#   packages/react-native-enriched-markdown/lib/module/web/wasm/md4c.js and its map
#   packages/react-native-enriched-markdown/src/web/wasm/md4c.js
#
# Use base64 for a text-only JavaScript artifact, including on newer Emscripten.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CPP_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
OUT_DIR="${OUT_DIR:-$REPO_ROOT/packages/react-native-enriched-markdown/src/web/wasm}"

mkdir -p "$OUT_DIR"

echo "Building md4c WASM…"

# Compile the C file separately (no -std=c++17)
emcc \
  -I "$CPP_ROOT" \
  -O2 \
  -c "$CPP_ROOT/md4c/md4c.c" \
  -o "$OUT_DIR/md4c.o"

# Compile C++ sources and link everything together
emcc \
  "$SCRIPT_DIR/md4c_wasm.cpp" \
  "$SCRIPT_DIR/ASTSerializer.cpp" \
  "$CPP_ROOT/parser/MD4CParser.cpp" \
  "$OUT_DIR/md4c.o" \
  -I "$CPP_ROOT" \
  -I "$SCRIPT_DIR" \
  -O2 \
  -std=c++17 \
  -Wswitch \
  -s WASM=1 \
  -s SINGLE_FILE=1 -s SINGLE_FILE_BINARY_ENCODE=0 \
  -s EXPORTED_FUNCTIONS='["_parseMarkdown"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString"]' \
  -s ENVIRONMENT='web' \
  -s MODULARIZE=1 \
  -s EXPORT_NAME='createMd4cModule' \
  -s STACK_SIZE=8MB \
  -s INITIAL_MEMORY=16MB \
  -s MAXIMUM_MEMORY=512MB \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s GROWABLE_ARRAYBUFFERS=0 \
  -o "$OUT_DIR/md4c.js"

rm "$OUT_DIR/md4c.o"

echo "Done → $OUT_DIR/md4c.js"

# The package entry point loads lib/module. Keep it in sync on default builds
# while allowing OUT_DIR to produce a standalone parser for comparison.
if [[ "$OUT_DIR" == "$REPO_ROOT/packages/react-native-enriched-markdown/src/web/wasm" ]]; then
  cd "$CPP_ROOT/.."
  node --input-type=commonjs <<'NODE'
const fs = require("node:fs");
const babel = require("@babel/core");
const source = "src/web/wasm/md4c.js";
const target = "lib/module/web/wasm/md4c.js";
const { code, map } = babel.transformFileSync(source, {
  babelrc: false,
  configFile: false,
  sourceMaps: true,
  sourceFileName: "../../../" + source,
});
fs.writeFileSync(target, code + "\n//# sourceMappingURL=md4c.js.map\n");
fs.writeFileSync(target + ".map", JSON.stringify(map) + "\n");
NODE
fi
