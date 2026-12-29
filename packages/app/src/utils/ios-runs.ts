import { iosBridge } from "./ios-bridge";

const counts = new Map<string, number | null>();
let timer: ReturnType<typeof setTimeout> | undefined;

function currentCount() {
  let total = 0;
  let connected = false;
  for (const count of counts.values()) {
    if (count === null) continue;
    connected = true;
    total += count;
  }
  return connected ? total : -1;
}

export function activityAction(action: "start" | "stop" | "status") {
  return iosBridge?.invoke<string>("ios_runs", { count: currentCount(), action });
}

function schedule(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const count = currentCount();
    // A disconnected client cannot confirm completion. Let its last reading go stale.
    if (count < 0) return;
    void iosBridge?.invoke("ios_runs", { count }).catch(() => {});
    schedule(30000);
  }, delay);
}

export function trackRuns(serverId: string, count: number | null) {
  if (!iosBridge) return;
  counts.set(serverId, count);
  schedule(200);
  return () => {
    counts.delete(serverId);
    schedule(200);
  };
}
