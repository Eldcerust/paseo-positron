# Paseo Positron

[Eldcerust](https://github.com/Eldcerust) maintains Paseo Positron, an independent desktop and mobile port of [Paseo](https://github.com/getpaseo/paseo) for running and monitoring coding agents. For the official app and releases, visit the upstream project.

Maintainers should follow the [Positron upstream sync and release checklist](docs/positron-sync.md) when bringing in upstream changes or shipping mobile builds.

## Why Bun, ElysiaJS, and Tauri?

In the original desktop app, Electron provides a window, a browser engine, and a way to run JavaScript outside the browser. Replacing Electron with Tauri changes all three. Tauri supplies the window and uses the system webview, but the app still needs to start the Paseo daemon and deliver the web interface. That’s where Bun and ElysiaJS come in.

This comparison uses [the upstream Paseo revision this port integrated](https://github.com/getpaseo/paseo/tree/852df24f1313a30c5b1df462e2ddb06a012b0510) as its baseline.

| Desktop responsibility | Original Paseo | Paseo Positron |
| --- | --- | --- |
| Render the interface | Electron `BrowserWindow` with bundled Chromium | Tauri window with the system webview |
| Start the local daemon | Electron’s desktop manager launches a Node.js entry point | The Bun UI host launches the daemon using the packaged Bun runtime |
| Load a chat or asset | Electron handles `paseo://app/…` requests | Bun listens on `127.0.0.1` and ElysiaJS routes HTTP requests |
| Implement the daemon API | Express | Express in the initial port, with an ElysiaJS migration underway |

The web interface and daemon remain the two ends of the application. The biggest change is how the desktop connects them.

### Why Bun?

**Original Paseo.** The [desktop daemon manager](https://github.com/getpaseo/paseo/blob/852df24f1313a30c5b1df462e2ddb06a012b0510/packages/desktop/src/daemon/daemon-manager.ts) prepares a Node.js command and asks Paseo’s `startDaemonInstance` helper to start or acquire a managed daemon. Its [launcher](https://github.com/getpaseo/paseo/blob/852df24f1313a30c5b1df462e2ddb06a012b0510/packages/desktop/src/daemon/node-entrypoint-launcher.ts) sets `ELECTRON_RUN_AS_NODE` so an Electron executable can run JavaScript without opening another browser window. That’s a useful capability when Electron already ships with the app.

**Positron.** Moving to Tauri removes that built-in Node.js launch path. We still want to reuse Paseo’s daemon management code, including how it finds an existing instance. The [Bun UI host](packages/desktop-bun/src/ui-host-entry.js) calls the same `startDaemonInstance` helper and supplies its own executable to run the supervisor. If you supply a daemon address at launch, it connects there instead.

We chose Bun because we also need a local web server. The same runtime that starts the daemon can read the frontend files with `Bun.file`, serve them with `Bun.serve`, and run system utilities with `Bun.spawn`. This keeps the JavaScript startup logic together and gives the Rust shell a simple job. It launches the host and waits for the local URL to open.

Live output is where the choice matters most. Opening a chat loads a page once, but an agent can keep sending output for minutes. The host uses Bun’s WebSocket support to relay those messages in both directions. It waits for the daemon connection to open before accepting the interface’s connection. If the daemon is unavailable, the interface gets an error immediately instead of opening a chat that looks connected and stays silent.

The cost is runtime compatibility. The host depends on Bun-specific APIs, so we have to package and test the Bun runtime on every supported desktop platform. Running the same entry point under Node.js would require changes.

### Why ElysiaJS?

**Original Paseo.** When you reload a chat in the packaged app, Electron sends the `paseo://app/…` URL to a [custom protocol handler](https://github.com/getpaseo/paseo/blob/852df24f1313a30c5b1df462e2ddb06a012b0510/packages/desktop/src/app-scheme.ts). The handler looks up bundled files and falls back to `index.html` for frontend routes. The [daemon’s Express server](https://github.com/getpaseo/paseo/blob/852df24f1313a30c5b1df462e2ddb06a012b0510/packages/server/src/server/bootstrap.ts) handles API requests separately.

**Positron.** The webview opens a local HTTP address. Now a chat page, a clipboard request, and an API call can all arrive at the same server. They need different treatment. For example, a missing API endpoint should return the daemon’s response, even if the frontend would happily render a page at that path.

We chose ElysiaJS to make those routing rules explicit. The initial port kept ElysiaJS in the Bun host and retained Express in the [daemon](packages/server/src/server/bootstrap.ts). This let us change how the desktop serves the app while keeping the API stable for other Paseo clients.

The [route table](packages/desktop-bun/src/ui-host.js) matches specific requests first and leaves the frontend fallback until last.

| Request | What Positron does |
| --- | --- |
| `/__paseo_ui/health` | Reports that the local UI host is running and identifies its daemon target. |
| `/__paseo_ui/clipboard` | Handles clipboard operations on the desktop running the app. |
| `/__paseo_ui/update` | Passes update requests to the desktop updater when available. |
| `/api/*` | Forwards the request to the Paseo daemon. |
| Other GET requests | Serves a web asset or the app entry page for a frontend route. |

One small decision here protects compatibility with upstream Paseo. We disable automatic body parsing on proxy routes. If the interface sends JSON, the host passes the original bytes through without decoding and rebuilding the payload. That lets the daemon own the API format and keeps the desktop router from needing a matching change every time a request gains a field.

Elysia adds a framework dependency for a relatively small number of routes. The benefit is that contributors can see which operations run locally and which cross into the daemon in one place. The long-lived `/ws` connection stays in Bun, where the host can manage connection failures and limit how much data queues up when one side falls behind.

### Why Tauri?

**Original Paseo.** The [Electron main process](https://github.com/getpaseo/paseo/blob/852df24f1313a30c5b1df462e2ddb06a012b0510/packages/desktop/src/main.ts) creates a `BrowserWindow`, configures its preload script, and opens `paseo://app`. Shipping Chromium gives the team control over the browser version that renders the interface on every desktop.

**Positron.** We chose Tauri so we could keep Paseo’s chat, terminal, and diff views while using the browser engine already available on the machine. The [Rust shell](packages/desktop-bun/src-tauri/src/main.rs) starts the Bun host, waits for its ready message, and opens the returned loopback URL in a webview. It also handles native behavior such as window focus and microphone permissions.

This changes what we distribute. Positron ships its shell, Bun runtime, and application files, while the platform supplies the browser engine. That removes a bundled copy of Chromium from the desktop package. Actual startup time and memory use still depend on the platform, the workspace, and the agents you run.

The biggest trade-off is consistency. Electron gives developers a known Chromium version across platforms. With Tauri, the same interface can behave differently on macOS, Windows, and Linux. We’ve already had to account for [Linux WebKit rendering issues](packages/desktop-bun/src-tauri/src/renderer.rs). That makes scrolling, text input, and long-running terminal sessions particularly important to verify on each platform.

The [iOS and Android shell](mobile-shell) also uses Tauri to host the shared interface. The local Bun host and routing described above are specific to the desktop architecture.

### Following a live agent reply

When an agent writes a line of output, the daemon sends it over its WebSocket connection to the Bun host. The host forwards the message to the webview, preserving whether it arrived as text or binary data. The web interface then updates the chat or terminal. Elysia handled the HTTP requests that loaded the interface, and Tauri keeps the window open. Neither needs to interpret each agent message.

You can trace this behavior in the [UI host tests](packages/desktop-bun/src/ui-host.test.ts), which cover HTTP forwarding, clipboard access, rejected requests from other origins, and text and binary WebSocket messages.

## What changes next in the daemon?

### Moving HTTP routes from Express to ElysiaJS

The original daemon uses Express for requests such as fetching server status and downloading files. The desktop host already uses ElysiaJS to forward those requests. Moving the daemon routes to ElysiaJS would let contributors use the same routing framework on both sides and give us a chance to measure how much time the daemon spends processing HTTP requests.

**The migration is in progress.** It covers the public API, local-only endpoints, and Model Context Protocol (MCP) connections, including tunnels. Each listener has to preserve its existing behavior. For example, a file download should start streaming before the entire file is in memory, and a request without valid credentials should still receive the expected error. We need to verify routing, streaming, and error handling under both Bun and Node.js.

### Why live output needs a separate benchmark

Once a chat has a WebSocket connection, each new line of agent output bypasses the Express router. Even a substantial improvement in HTTP throughput could leave chat and terminal responsiveness unchanged.

The [daemon’s WebSocket server](packages/server/src/server/websocket-server.ts) uses the `ws` library. The desktop host already uses Bun’s native WebSocket support. **Using native Bun WebSockets in the daemon is a proposal.** To evaluate it, we would replay the same terminal output through both implementations and measure how long messages take to reach the interface, including when a client falls behind.

### How we’ll measure the impact

| Workload | What to compare against the original implementation |
| --- | --- |
| Repeated API requests and large downloads | Typical and 95th-percentile response times, CPU use, and peak memory |
| Live chats and busy terminals | Message delivery latency, time spent encoding messages, and queued data per client |
| An open workspace with no active agents | Idle memory and background CPU use |
| A cold launch | Time until the daemon is ready and the first chat is usable |

We’ll compare one change at a time on the same machine and workspace. If profiling points to message encoding, buffering, or provider startup, those are better places to focus than the HTTP router. Any change must keep existing Paseo clients compatible. No performance gains are claimed yet.

## Credits

[Mohamed Boudra](https://github.com/moboudra) and the [Paseo contributors](https://github.com/getpaseo/paseo/graphs/contributors) created the original project. Positron builds on the Bun and Tauri work of [Marcel Wysocki](https://github.com/maci0) and contributors to [his Paseo fork](https://github.com/maci0/paseo).

See [LICENSE](LICENSE) for copyright and licensing terms.
