#!/bin/bash
# From repo root after building the Linux release. Requires Xvfb and xdotool.
set -eu
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cp packages/desktop-bun/src-tauri/target/release/paseo-positron "$work/"
cd "$work"
cat >paseo-positron-cli <<'PY'
#!/usr/bin/python3
import http.server as h,json
import os
assert os.getenv("WEBKIT_DISABLE_COMPOSITING_MODE")==os.getenv("EXPECTED_WEBKIT")
class Page(h.BaseHTTPRequestHandler):
 def do_GET(self):
  self.send_response(200)
  self.send_header("Content-Type","text/html")
  self.end_headers()
  self.wfile.write(b"""<style>div{height:300px;overflow:auto;transform:translateZ(0)}p{height:50px}</style><div id="feed"></div><script>
let f=document.querySelector('div');f.innerHTML='<p>message</p>'.repeat(500);
let n=0;function frame(){f.scrollTop=(n*31)%20000;f.firstChild.style.transform='translateY('+n+'px)';if(++n%60===0&&f.scrollTop>0)fetch('/frame/'+n);requestAnimationFrame(frame)}frame()</script>""")
s=h.HTTPServer(("127.0.0.1",0),Page)
print(json.dumps(dict(type="paseo-ui-ready",url="http://127.0.0.1:%d/"%s.server_port)),flush=True)
s.serve_forever()
PY
chmod +x paseo-positron-cli
cat >run <<'RUN'
set -eu
export HOME="$PWD/home-$1" GDK_BACKEND=x11
mkdir -p "$HOME"; unset WAYLAND_DISPLAY WEBKIT_DISABLE_DMABUF_RENDERER
unset WEBKIT_DISABLE_COMPOSITING_MODE EXPECTED_WEBKIT
if [ "$1" = override ]; then export WEBKIT_DISABLE_COMPOSITING_MODE=0 EXPECTED_WEBKIT=0; fi
./paseo-positron >"$1.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 4
web=$(pgrep -P "$pid" -x WebKitWebProces | head -1)
ps -L -p "$web" -o comm= | sort | uniq -c >"$1.threads"
for i in {1..12}; do xdotool mousemove 120 150 click 5 click 4; done
sleep 4
grep -E 'renderer |GET /frame' "$1.log" | tail -4
grep -q 'GET /frame/240 ' "$1.log"
if grep -Eq 'renderer (unresponsive|terminated)' "$1.log"; then exit 1; fi
if [ "$1" = default ]; then
    grep -q 'accelerated compositing disabled' "$1.log"
    if grep -Eq 'Core: Scrolling|eadedCompositor' "$1.threads"; then exit 1; fi
fi
RUN
for mode in default override; do
    timeout 30 dbus-run-session -- xvfb-run -a -n 270 bash run "$mode" 2>err || { tail -6 err; exit 1; }
    echo "$mode passed"
done
