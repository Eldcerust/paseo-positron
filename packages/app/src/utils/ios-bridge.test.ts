import { expect, it, vi } from "vitest";

it("handles native activity, network recovery and cleanup", async () => {
  const events = new EventTarget();
  vi.stubGlobal("__PASEO_MOBILE__", true);
  vi.stubGlobal("__TAURI_INTERNALS__", {});
  vi.stubGlobal("window", events);
  vi.stubGlobal("document", { hidden: false });
  try {
    const { subscribeIosActivity } = await import("./ios-bridge");
    const update = vi.fn();
    const stop = subscribeIosActivity(update);
    for (const detail of [false, true]) {
      events.dispatchEvent(Object.assign(new Event("paseo-ios-active"), { detail }));
    }
    events.dispatchEvent(new Event("online"));
    stop();
    events.dispatchEvent(new Event("online"));
    expect(update.mock.calls).toEqual([[false], [true], [true]]);
  } finally {
    vi.unstubAllGlobals();
  }
});
