import type { ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import type { PluginProcessRequest } from "./plugin-process-protocol.js";

// Only explicitly selected, mutually trusted plugins can share globals and a failure domain.
const pilot = ["inline-image-preview", "skills-fork", "workspace-links-fork", "terracotta-themes"];
const extended = [
  [...pilot, "paseo-notice-filter", "open-with", "git-tree"],
  ["progress", "task-watch", "pi-functions", "pill-hub", "chat-title"],
  ["paseo-cafe", "local-llm-monitor", "paseo-exporter-fork", "refined-chat", "file-preview"],
];

export function sharedHosts(
  mode: string | undefined,
  spawn: () => ChildProcess,
  log: (group: number, text: string) => void,
) {
  const hosts = new Map<string, SharedPluginHost>();
  const groups = mode === "extended" ? extended : [];
  if (mode === "pilot") groups.push(pilot);
  groups.forEach((ids, group) => {
    const host = new SharedPluginHost(spawn, (text) => log(group, text));
    for (const id of ids) hosts.set(id, host);
  });
  return hosts;
}

export class SharedMember extends EventEmitter {
  connected = true;
  killed = false;
  constructor(
    private host: ChildProcess,
    readonly slot: number,
  ) {
    super();
  }

  send(message: PluginProcessRequest, callback?: (error: Error | null) => void) {
    if (!this.connected || !this.host.connected) {
      callback?.(new Error("Shared plugin host disconnected"));
      return false;
    }
    return this.host.send({ slot: this.slot, message }, callback);
  }

  close() {
    if (!this.connected) return;
    this.connected = false;
    this.emit("close", null, null);
  }

  // Normal shutdown closes only the member. Forced termination must also stop
  // a wedged event loop or uncooperative plugin code and invalidate its peers.
  kill(signal: NodeJS.Signals = "SIGKILL") {
    this.killed = true;
    return this.connected && this.host.kill(signal);
  }
  disconnect() {
    this.kill();
  }
}

class SharedPluginHost {
  private host?: ChildProcess;
  private disabled = false;
  private nextSlot = 0;
  private members = new Map<number, SharedMember>();

  constructor(
    private spawn: () => ChildProcess,
    private log: (text: string) => void,
  ) {}

  acquire() {
    if (this.disabled) return null;
    if (this.host && (!this.host.connected || this.host.killed)) return null;
    if (!this.host) {
      const host = this.spawn();
      this.host = host;
      for (const stream of [host.stdout, host.stderr]) {
        stream?.on("data", (chunk) => this.log(String(chunk)));
      }
      host.on("message", (frame: { slot: number; closed?: boolean; message?: unknown }) => {
        if (host !== this.host || !frame) return;
        const member = this.members.get(frame.slot);
        if (!member) return;
        if (!frame.closed) {
          member.emit("message", frame.message);
          return;
        }
        this.members.delete(frame.slot);
        if (!this.members.size) {
          this.host = undefined;
          host.kill("SIGKILL");
        }
        member.close();
      });
      host.on("error", (error) => this.log(error.message));
      host.once("close", () => {
        if (host !== this.host) return;
        this.host = undefined;
        // Retry through the ordinary dedicated path on subsequent starts.
        this.disabled = true;
        this.log("Shared host exited unexpectedly. Disabling sharing until daemon restart.");
        const members = [...this.members.values()];
        this.members.clear();
        for (const member of members) member.close();
      });
    }
    const member = new SharedMember(this.host, ++this.nextSlot);
    this.members.set(member.slot, member);
    return member;
  }
}
