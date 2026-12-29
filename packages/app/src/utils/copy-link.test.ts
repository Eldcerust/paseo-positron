import { afterEach, expect, it, vi } from "vitest";

const setStringAsync = vi.hoisted(() => vi.fn());
vi.mock("expo-clipboard", () => ({ setStringAsync }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.clearAllMocks();
});

it.each([true, false])(
  "copies the exact web URL through native mobile IPC (Android %s)",
  async (android) => {
    const invoke = vi.fn().mockResolvedValue(null);
    vi.stubGlobal("__PASEO_MOBILE__", true);
    vi.stubGlobal("__TAURI_INTERNALS__", { invoke });
    vi.stubGlobal("__PASEO_ANDROID__", android);
    const { copyLink } = await import("./copy-link");
    const { iosBridge } = await import("./ios-bridge");
    expect(Boolean(iosBridge)).toBe(!android);
    const url =
      "https://github.com/Eldcerust/example/releases/download/v1/test%20file.apk?x=1&y=2#notes";
    await copyLink(url);
    expect(invoke).toHaveBeenCalledWith("copy_link_url", { url });
    expect(setStringAsync).not.toHaveBeenCalled();
    await copyLink("paseo://pair");
    expect(setStringAsync).toHaveBeenCalledWith("paseo://pair");
  },
);

it("keeps the Expo clipboard outside the mobile shell", async () => {
  const { copyLink } = await import("./copy-link");
  await copyLink("https://example.org/");
  expect(setStringAsync).toHaveBeenCalledWith("https://example.org/");
});

it("uses the normal clipboard in Tauri desktop even when IPC is available", async () => {
  const invoke = vi.fn();
  vi.stubGlobal("__TAURI_INTERNALS__", { invoke });
  const { copyLink } = await import("./copy-link");
  await copyLink("https://example.org/pair");
  expect(setStringAsync).toHaveBeenCalledWith("https://example.org/pair");
  expect(invoke).not.toHaveBeenCalled();
});
