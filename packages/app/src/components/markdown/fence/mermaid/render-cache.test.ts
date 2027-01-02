import { beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
});
const light = { colorScheme: "light", width: 100, height: 50 } as const;

it("replaces dimensions without evicting another entry and matches exact source and theme", async () => {
  const { cacheRender, readCachedRender } = await import("./render-cache");
  for (let i = 0; i < 50; i++) cacheRender({ ...light, source: String(i) });
  cacheRender({ ...light, source: "1", width: 240 });
  expect(readCachedRender("0", "light")).toBeTruthy();
  expect(readCachedRender("1", "light")?.width).toBe(240);
  expect(readCachedRender("1 ", "light")).toBeNull();
  expect(readCachedRender("1", "dark")).toBeNull();
  cacheRender({ ...light, source: "1", colorScheme: "dark" });
  expect(readCachedRender("0", "light")).toBeNull();
  expect(readCachedRender("1", "dark")?.width).toBe(100);
});
it("evicts enough sources to fit, ignores oversized entries and credits replaced entries once", async () => {
  const { cacheRender, readCachedRender } = await import("./render-cache");
  const quarter = "x".repeat(65536);
  for (const source of [quarter, quarter, "y".repeat(65536), quarter.repeat(2)])
    cacheRender({ ...light, source });
  expect(readCachedRender(quarter, "light")).toBeTruthy();
  cacheRender({ ...light, source: quarter.repeat(4) + "!" });
  expect(readCachedRender(quarter, "light")).toBeTruthy();
  expect(readCachedRender(quarter.repeat(4) + "!", "light")).toBeNull();
  cacheRender({ ...light, source: quarter.repeat(4) });
  expect(readCachedRender(quarter, "light")).toBeNull();
  expect(readCachedRender(quarter.repeat(2), "light")).toBeNull();
  expect(readCachedRender(quarter.repeat(4), "light")?.height).toBe(50);
});
