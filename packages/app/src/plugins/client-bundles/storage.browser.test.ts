import { expect, test, vi } from "vitest";
import { createHostPluginClientBundleStore } from "./index.web";

async function sha256(contents: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(contents));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

test("browser bundles survive a fresh store and remain isolated by host", async () => {
  const first = createHostPluginClientBundleStore("bundle-test-host-a");
  const second = createHostPluginClientBundleStore("bundle-test-host-b");
  const clientBundle = "bundle".repeat(250_000);
  const entry = {
    id: "same-plugin",
    clientBundle,
    clientBundleHash: await sha256(clientBundle),
  };
  const otherCode = "other host code";
  const other = {
    id: entry.id,
    clientBundle: otherCode,
    clientBundleHash: await sha256(otherCode),
  };
  try {
    await first.replace([entry]);
    await second.replace([other]);
    expect(await createHostPluginClientBundleStore("bundle-test-host-a").load()).toEqual([entry]);
    expect(await createHostPluginClientBundleStore("bundle-test-host-b").load()).toEqual([other]);
    await first.replace([]);
    expect(await createHostPluginClientBundleStore("bundle-test-host-a").load()).toEqual([]);
    expect(await second.load()).toEqual([other]);
  } finally {
    await first.replace([]);
    await second.replace([]);
  }
});

test("a returning open reuses verified bundles on a page without Web Crypto (plain http)", async () => {
  const clientBundle = "insecure origin bundle ✓ ".repeat(40_000);
  const entry = {
    id: "plain-http-plugin",
    clientBundle,
    clientBundleHash: await sha256(clientBundle),
  };
  const tampered = {
    id: "tampered-plugin",
    clientBundle: "original",
    clientBundleHash: await sha256("original"),
  };
  const store = createHostPluginClientBundleStore("bundle-test-host-insecure");
  // `replace()` stores contents under the hash in the file name, so a changed body under the
  // original hash is a stored bundle that no longer matches its hash.
  await store.replace([entry, { ...tampered, clientBundle: "changed" }]);
  // A page served over plain http is not a secure context: `crypto.subtle` is undefined there.
  Object.defineProperty(globalThis.crypto, "subtle", { value: undefined, configurable: true });
  try {
    expect(await createHostPluginClientBundleStore("bundle-test-host-insecure").load()).toEqual([
      entry,
    ]);
  } finally {
    delete (globalThis.crypto as { subtle?: unknown }).subtle;
    await store.replace([]);
  }
});

test("Tauri loads or replaces a host's bundles in a single invocation", async () => {
  const calls: unknown[][] = [];
  const entry = { id: "panel", clientBundle: "abc", clientBundleHash: await sha256("abc") };
  vi.stubGlobal("__PASEO_MOBILE__", true);
  const previous = Object.getOwnPropertyDescriptor(window, "__TAURI_INTERNALS__");
  Object.defineProperty(window, "__TAURI_INTERNALS__", {
    configurable: true,
    value: {
      async invoke(command: string, args: unknown) {
        calls.push([command, args]);
        return [entry];
      },
    },
  });
  try {
    const store = createHostPluginClientBundleStore("phone-host");
    expect(await store.sha256(entry.clientBundle)).toBe(entry.clientBundleHash);
    await store.replace([entry]);
    expect(await store.load()).toEqual([entry]);
    expect(calls).toEqual([
      ["plugin_cache", { host: "phone-host", bundles: [entry] }],
      ["plugin_cache", { host: "phone-host", bundles: null }],
    ]);
  } finally {
    vi.unstubAllGlobals();
    if (previous) Object.defineProperty(window, "__TAURI_INTERNALS__", previous);
    else Reflect.deleteProperty(window, "__TAURI_INTERNALS__");
  }
});

test("Tauri desktop persists plugin bundles without mobile IPC", async () => {
  const invoke = vi.fn();
  vi.stubGlobal("__TAURI_INTERNALS__", { invoke });
  const entry = { id: "panel", clientBundle: "abc", clientBundleHash: await sha256("abc") };
  const store = createHostPluginClientBundleStore("desktop-host");
  try {
    await store.replace([entry]);
    expect(await createHostPluginClientBundleStore("desktop-host").load()).toEqual([entry]);
    expect(invoke).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    await store.replace([]);
  }
});
