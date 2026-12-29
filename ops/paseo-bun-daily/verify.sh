#!/bin/bash
set -euo pipefail
cd /tmp/src
checks=(
  packages/app/index.ts
  packages/app/src/{agent-stream/{strategy-web.tsx,web-virtualization{,.test}.ts},storage/deferred-web-persist-storage{,.test}.ts}
  packages/app/src/terminal/runtime/terminal-emulator-runtime{,.browser.test}.ts
  packages/app/src/utils/{relative-time-ticker{,.test},copy-link.test,ios-bridge,ios-bridge.test,ios-runs.test}.ts
  packages/app/src/{components/resize-handle/use-edge-resize.ts,mobile-panels/gestures.ts,devices/copyable-link.tsx}
  packages/app/src/plugins/client-bundles/{index.web,storage.browser.test}.ts
  packages/app/src/screens/workspace/explorer-sidebar/{frame.tsx,frame.browser.test.tsx,explorer-insets.ts,geometry.browser.test.tsx}
  packages/app/src/polyfills/ios-storage.ts
)
for file in "${checks[@]}"; do test -f "$file" || { echo "Missing regression target $file"; exit 1; }; done
npm run lint -- "${checks[@]}"
npm run typecheck --workspace=@getpaseo/app
bun test packages/desktop-bun/src/{ui-host,updater}.test.ts scripts/{trace-path,linux-desktop,aot-module-path}.test.ts
node_modules/.bin/vitest run --maxWorkers=1 plugins/workspace-board/server/board.test.ts
(
  cd packages/server
  ../../node_modules/.bin/vitest run --maxWorkers=1 src/server/config-lan-pairing.test.ts src/server/lan-discovery/{daemon-lan-pairing,discovery,lan-discovery}.test.ts src/server/agent/agent-shell.test.ts
)
(
  cd packages/app
  ../../node_modules/.bin/vitest run --maxWorkers=1 src/components/markdown/streaming.test.ts src/mcp-server/connect-apps.test.ts src/utils/{ios-bridge,ios-runs,copy-link,relative-time-ticker}.test.ts src/storage/deferred-web-persist-storage.test.ts src/agent-stream/{web-virtualization.test.ts,strategy-web.test.tsx} src/terminal/runtime/terminal-emulator-runtime.test.ts src/mobile-panels/gesture-intent.test.ts src/plugins/timeline/{model.test.ts,post-reply.test.ts,projection.test.ts,view.test.tsx} src/devices/{use-relay-pairing.test.tsx,relay-state.test.ts,device-key-store.test.ts}
  # Pin Chromium and prebundle the imports which otherwise trigger Vite reloads.
  trap 'rm -f vitest.local.mts' EXIT
files=(src/plugins/{workspace-panels/panel,composer-pill-items/index,sidebar-view/index}.browser.test.tsx src/components/resize-handle/use-edge-resize.browser.test.tsx src/components/resize-handle.browser.test.tsx src/terminal/runtime/terminal-emulator-runtime.browser.test.ts src/plugins/client-bundles/storage.browser.test.ts src/screens/workspace/explorer-sidebar/{geometry,frame}.browser.test.tsx src/devices/relay-row.browser.test.tsx)
python3 - "${files[@]}" <<'PY'
from pathlib import Path
import sys,json
s=Path("vitest.config.ts").read_text().replace("launchOptions: {",'launchOptions: {executablePath: "/usr/bin/chromium",').replace('include: ["src/**/*.browser.{test,spec}.{ts,tsx}"]',"include: "+json.dumps(sys.argv[1:])).replace('  optimizeDeps: {','  optimizeDeps: { entries:'+json.dumps(sys.argv[1:])+',')
s=s.replace('      "react/jsx-runtime",','      "@xterm/addon-webgl","@xterm/addon-clipboard","@xterm/addon-fit","@xterm/addon-image","@xterm/addon-search","@xterm/addon-unicode11","@xterm/addon-unicode-graphemes","@xterm/addon-web-links","@xterm/xterm","expo-router/build/Route","react/jsx-runtime",',1)
Path("vitest.local.mts").write_text(s)
PY
../../node_modules/.bin/vitest run --config vitest.local.mts --maxWorkers=1 "${files[@]}"
)
(
  cd mobile-shell
  cargo test --locked --manifest-path cache-tests/Cargo.toml
  node sidebar-test.mjs
  node interaction-test.mjs
  node pill-test.mjs
  cp -a ../packages/app/dist web
  node prepare.mjs
  mkdir -p node_modules
  ln -s ../../packages/desktop-bun/node_modules/elysia node_modules/elysia
  bun host.ts >/tmp/mobile-host.log 2>&1 &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
  sleep 1
  kill -0 "$pid"
  node migration-test.mjs
  node activity-test.mjs
)
bun run test:bun
./dist/paseo-bun/paseo-bun-desktop --version
node --input-type=module <<'JS'
import { chromium } from "playwright-core"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { strict as assert } from "node:assert"
const home=mkdtempSync(join(tmpdir(),"desktop-check-"))
const launcher=spawn("./dist/paseo-bun/paseo-bun",["ui-host","--port","0","--daemon-url","http://127.0.0.1:1"],{env:{PATH:"/usr/bin:/bin",HOME:home,PASEO_HOME:home},stdio:["ignore","pipe","inherit"]})
let browser
try {
 const [response]=await once(launcher.stdout,"data")
 const url=JSON.parse(response.toString()).url
 assert.equal(new URL(url).hostname,"127.0.0.1")
 const health=await (await fetch(new URL("/__paseo_ui/health",url))).json()
 assert.equal(health.framework,"elysia")
 assert.equal(health.ok,true)
 browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on("pageerror",e=>errors.push(e.message.slice(0,150)))
 await page.addInitScript(()=>{
  window.mobileCalls=[]
  window.__TAURI_INTERNALS__={invoke:async (cmd)=>{window.mobileCalls.push(cmd);throw new Error('no mobile command')}}
  localStorage.setItem("@paseo:client-id-v1","cid_desktop_rebuild_test")
 })
 await page.goto(url)
 await page.locator("#root").filter({hasText:/\w+/}).waitFor({timeout:18000})
 await page.waitForTimeout(1000)
 const ui=await page.locator("#root").innerText()
 console.log("Desktop startup:",ui.slice(0,120).replace(/\n/g," "))
 console.log("Errors:",errors.slice(0,3))
 const mobileCalls=await page.evaluate(()=>window.mobileCalls.filter(cmd=>["preference","plugin_cache","ios_runs","ios_notify","take_ios_tap"].includes(cmd)))
 assert.deepEqual(mobileCalls,[])
 assert.equal(errors.length,0)
 assert(ui.trim().length>3)
}finally{if(browser)await browser.close();launcher.kill("SIGTERM")}
JS
git diff --exit-code --quiet HEAD
