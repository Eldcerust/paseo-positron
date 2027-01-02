import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("enables Rust by default and respects individual opt-outs", async () => {
  vi.stubGlobal("__positronDisabled", ["history"]);
  const bridge = await import("./positron-rust.js");
  expect(bridge.rustFuzzy).toBeUndefined();
  expect(bridge.rustCompact?.("abc", "a_b/C")).toBe(0);
});

it("uses the fallback while a WebView compiles the module asynchronously", async () => {
  vi.stubGlobal("document", {});
  const instantiate = WebAssembly.instantiate;
  let resume!: () => void;
  const pending = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const webView = Object.create(WebAssembly);
  webView.instantiate = async (source: BufferSource) => {
    await pending;
    return instantiate(source);
  };
  vi.stubGlobal("WebAssembly", webView);
  const bridge = await import("./positron-rust.js");
  expect(bridge.rustCompact?.("abc", "a_b/C")).toBeUndefined();
  resume();
  await bridge.browserRustReady;
  expect(bridge.rustCompact?.("abc", "a_b/C")).toBe(0);
});

it("keeps TypeScript available when browser policy blocks Wasm", async () => {
  vi.stubGlobal("document", {});
  vi.spyOn(WebAssembly, "instantiate").mockRejectedValue(new Error("blocked"));
  const bridge = await import("./positron-rust.js");
  await bridge.browserRustReady;
  expect(bridge.rustCompact?.("abc", "a_b/C")).toBeUndefined();
  const { preparePathScorer } = await import("./search/text-match.js");
  expect(preparePathScorer("abc")("a_b/C")).not.toBeNull();
});

it("skips compilation on platforms without WebAssembly", async () => {
  vi.stubGlobal("WebAssembly", undefined);
  const bridge = await import("./positron-rust.js");
  expect(bridge.browserRustReady).toBeUndefined();
  expect(bridge.rustLines).toBeUndefined();
});
