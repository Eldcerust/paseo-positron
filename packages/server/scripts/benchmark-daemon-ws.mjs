// Run in a dedicated Bun process. Only the benchmark exposes a second loopback port.
// Exercise the same daemon's admission, hello, session and terminal frame send code.
import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { WebSocket } from "ws";
import {
  encodeTerminalStreamFrame,
  TerminalStreamOpcode,
} from "@getpaseo/protocol/terminal-stream-protocol";
import { MAX_WEBSOCKET_MESSAGE_BYTES } from "@getpaseo/protocol/websocket-message-limit";
import { createTestPaseoDaemon } from "../src/server/test-utils/paseo-daemon.ts";
import { VoiceAssistantWebSocketServer } from "../src/server/websocket-server.ts";
import { MAX_PHYSICAL_SOCKET_BUFFERED_BYTES } from "../src/server/websocket/physical-socket.ts";

class NativePeer extends EventEmitter {
  maxFrameBytes = 512 * 1024;
  pending = [];
  get readyState() {
    return this.socket.readyState;
  }
  get bufferedAmount() {
    return this.socket.getBufferedAmount();
  }
  close(code, reason) {
    this.socket.close(code, reason);
  }
  terminate() {
    this.socket.terminate();
  }
  pause() {
    this.paused = true;
  }
  resume() {
    this.paused = false;
    for (const frame of this.pending.splice(0)) this.emit("message", frame);
  }
  send(frame, done) {
    const n = this.socket.send(frame);
    if (n === 0) throw new Error("native frame dropped");
    if (n < 0 && done) this.once("drain", done);
    else done?.();
  }
}

function listenNative(host) {
  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(req, server) {
      if (new URL(req.url).pathname !== "/ws") return new Response(null, { status: 404 });
      const request = {
        headers: Object.fromEntries(req.headers),
        socket: {
          remoteAddress: server.requestIP(req)?.address,
          localAddress: "127.0.0.1",
          localPort: server.port,
        },
      };
      let status = 503;
      host.verifyWsUpgrade(request, new Set(), undefined, (ok, code) => {
        status = ok ? 101 : code;
      });
      if (status !== 101) return new Response(null, { status });
      const peer = new NativePeer();
      peer.request = request;
      if (!server.upgrade(req, { data: peer })) return new Response(null, { status: 400 });
    },
    websocket: {
      maxPayloadLength: MAX_WEBSOCKET_MESSAGE_BYTES,
      backpressureLimit: MAX_PHYSICAL_SOCKET_BUFFERED_BYTES,
      closeOnBackpressureLimit: true,
      open(ws) {
        ws.data.socket = ws;
        void host.attachAuthenticatedSocket(ws.data, ws.data.request);
      },
      message(ws, frame) {
        if (ws.data.paused) ws.data.pending.push(frame);
        else ws.data.emit("message", frame);
      },
      drain(ws) {
        ws.data.emit("drain");
      },
      close(ws, code, reason) {
        ws.data.emit("close", code, reason);
      },
    },
  });
}

// --profile runs the same two workloads under Bun and Node (--import tsx).
const profile = process.argv.includes("--profile");
const jsc = profile && process.versions.bun ? await import("bun:jsc") : null;
function usage() {
  const { heapUsed, external } = process.memoryUsage();
  return { heapUsed: jsc?.heapSize() ?? heapUsed, external };
}
const frames = 512;
const text = "sample agent output ".repeat(100);
function agentMessage(i) {
  return {
    type: "session",
    message: {
      type: "agent_stream",
      payload: {
        agentId: "bench",
        timestamp: "2026-04-17T00:00:00.000Z",
        event: {
          type: "timeline",
          provider: "codex",
          item: { type: "assistant_message", text: i + " " + text },
        },
      },
    },
  };
}
const payload = Buffer.alloc(16384, 65);
async function sample(host, port, clientId, stream) {
  const start = performance.now();
  const ws = new WebSocket("ws://127.0.0.1:" + port + "/ws");
  const count = stream === "agent" ? 4096 : frames;
  let received = 0,
    wireBytes = 0;
  const ready = Promise.withResolvers();
  const complete = Promise.withResolvers();
  const timeout = setTimeout(() => ws.terminate(), 10000);
  ws.on("error", (err) => ready.reject(err));
  ws.on("close", () => {
    ready.reject(new Error("closed before hello"));
    complete.resolve(false);
  });
  ws.on("open", () =>
    ws.send(JSON.stringify({ type: "hello", clientId, clientType: "cli", protocolVersion: 1 })),
  );
  ws.on("message", (data, binary) => {
    if (!binary) {
      const message = JSON.parse(data.toString()).message;
      if (message?.payload?.status === "server_info") ready.resolve();
      if (message?.type === "agent_stream") {
        assert.equal(message.payload.event.item.text, received + " " + text);
        wireBytes += Buffer.byteLength(data);
        if (++received === count) complete.resolve(true);
      }
      return;
    }
    assert.equal(data.byteLength, payload.length + 2);
    assert.equal(data[0], TerminalStreamOpcode.Output);
    assert.equal(data[1], 7);
    assert.equal(data.readUInt32LE(2), received);
    wireBytes += data.byteLength;
    if (++received === count) complete.resolve(true);
  });
  try {
    await ready.promise;
    const helloMs = performance.now() - start;
    if (!stream) return { helloMs };
    const peer = [...host.sessions.keys()].at(-1);
    assert(peer);
    let buffered = 0;
    const before = usage();
    const allocatedBefore = jsc?.heapStats().mimalloc.allocated.total;
    let heapPeak = before.heapUsed,
      externalPeak = before.external;
    // Sample only the synchronous producer loop. Client message callbacks
    // cannot run before it yields. This excludes later socket drain work.
    const producerCpu = process.cpuUsage();
    const started = performance.now();
    for (let i = 0; i < count; i++) {
      if (stream === "agent") host.sendToClient(peer, agentMessage(i));
      else {
        payload.writeUInt32LE(i);
        const frame = encodeTerminalStreamFrame({
          opcode: TerminalStreamOpcode.Output,
          slot: 7,
          payload,
        });
        host.sendBinaryToClient(peer, frame);
      }
      if (profile && (i + 1) % 64 === 0) {
        const mem = usage();
        heapPeak = Math.max(heapPeak, mem.heapUsed);
        externalPeak = Math.max(externalPeak, mem.external);
      }
      buffered = Math.max(buffered, host.socketBufferedAmount(peer) ?? 0);
    }
    const { user, system } = process.cpuUsage(producerCpu);
    const nativeAllocated = jsc
      ? jsc.heapStats().mimalloc.allocated.total - allocatedBefore
      : undefined;
    assert(await complete.promise, "replay interrupted");
    return {
      helloMs,
      enqueueCpuUs: user + system,
      mibPerSecond: ((wireBytes / 1048576) * 1000) / (performance.now() - started),
      buffered,
      ...(profile
        ? {
            stream,
            count,
            wireBytes,
            nativeAllocated,
            heapGrowth: heapPeak - before.heapUsed,
            externalGrowth: externalPeak - before.external,
          }
        : {}),
    };
  } finally {
    if (ws.readyState < 2) {
      const closed = once(ws, "close");
      ws.close();
      await closed;
    }
    clearTimeout(timeout);
  }
}

async function main() {
  // Capture the test instance without adding benchmark APIs to shipped code.
  let host;
  const proto = VoiceAssistantWebSocketServer.prototype;
  const begin = proto.beginAcceptingConnections;
  proto.beginAcceptingConnections = function () {
    host = this;
    return begin.call(this);
  };
  const daemon = await createTestPaseoDaemon({ relayEnabled: false }).finally(() => {
    proto.beginAcceptingConnections = begin;
  });
  let native;
  try {
    if (profile) {
      for (let round = 0; round < 4; round++) {
        for (const kind of ["agent", "terminal"]) {
          const result = await sample(host, daemon.port, "profile-" + kind + round, kind);
          console.log(
            JSON.stringify({ runtime: process.versions.bun ?? process.version, round, ...result }),
          );
        }
      }
      return;
    }
    native = listenNative(host);
    const ports = { ws: daemon.port, native: native.port };
    const results = { ws: [], native: [] };
    for (let round = 0; round <= 10; round++) {
      for (const name of round % 2 ? ["ws", "native"] : ["native", "ws"]) {
        const id = "bench-" + name + "-" + round;
        const first = await sample(host, ports[name], id, true);
        const reconnect = await sample(host, ports[name], id, false);
        if (round) results[name].push({ ...first, reconnectMs: reconnect.helloMs });
      }
    }
    console.log(JSON.stringify({ bun: Bun.version, frames, results }));
  } finally {
    await native?.stop(true);
    await daemon.close();
  }
}
await main();
