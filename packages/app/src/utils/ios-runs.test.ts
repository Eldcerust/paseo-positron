import { it, expect, vi } from "vitest";

it("combines hosts, refreshes while active and never reports a disconnect as completion", async () => {
  vi.useFakeTimers();
  const invoke = vi.fn().mockResolvedValue(null);
  vi.stubGlobal("__PASEO_MOBILE__", true);
  vi.stubGlobal("__TAURI_INTERNALS__", { invoke });
  try {
    const { trackRuns, activityAction } = await import("./ios-runs");
    const a = trackRuns("a", 2);
    const b = trackRuns("b", 1);
    vi.advanceTimersByTime(30200);
    expect(invoke.mock.calls).toEqual([
      ["ios_runs", { count: 3 }],
      ["ios_runs", { count: 3 }],
    ]);
    a?.();
    b?.();
    const offline = trackRuns("a", null);
    vi.advanceTimersByTime(90000);
    expect(invoke).toHaveBeenCalledTimes(2);
    offline?.();
    await activityAction("start");
    expect(invoke).toHaveBeenLastCalledWith("ios_runs", { count: -1, action: "start" });
    invoke.mockClear();
    trackRuns("a", 0);
    vi.advanceTimersByTime(30200);
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke).toHaveBeenLastCalledWith("ios_runs", { count: 0 });
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
