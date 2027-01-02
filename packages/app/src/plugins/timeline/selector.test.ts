import { expect, it, vi } from "vitest";
import type { InstalledPlugin } from "../types";
import { projectPluginTimelineItems } from "./projection";
import { createTimelineSelector } from "./selector";

function fixture() {
  const transform = vi.fn(() => ({
    items: [{ type: "plugin", kind: "thought", version: 1, data: {} }],
  }));
  const plugin = {
    id: "chat",
    serverId: "a",
    locale: "en",
    lifetime: new AbortController(),
    timelineTransformers: [{ id: "thought", query: { itemType: "reasoning" }, transform }],
  } as unknown as InstalledPlugin;
  return { plugin, transform };
}
const rows = Array.from({ length: 1000 }, (_, i) => ({
  kind: "thought" as const,
  id: String(i),
  text: "test",
  status: "ready" as const,
  timestamp: new Date(0),
}));

it("reuses projected history across unrelated host and sidebar updates", () => {
  const { plugin, transform } = fixture();
  const select = createTimelineSelector("a");
  const initial = projectPluginTimelineItems(rows, select([plugin]));
  for (let i = 0; i < 10; i++) {
    const next = select([
      { ...plugin, sidebarViews: [] },
      { ...fixture().plugin, serverId: "b" },
    ]);
    expect(projectPluginTimelineItems(rows, next)[0]).toBe(initial[0]);
  }
  expect(transform).toHaveBeenCalledTimes(rows.length);
});
it("tracks in-place changes, priority, locale, reload and removal", () => {
  const { plugin } = fixture();
  const select = createTimelineSelector("a");
  expect(select([{ ...plugin, serverId: "b" }])).toBeUndefined();
  const first = select([plugin]);
  const other = fixture().plugin;
  plugin.timelineTransformers.push(...other.timelineTransformers);
  const second = select([plugin]);
  expect(second).not.toBe(first);
  plugin.timelineTransformers.reverse();
  const reversed = select([plugin]);
  expect(reversed).not.toBe(second);
  const translated = select([{ ...plugin, locale: "fr" }]);
  expect(translated).not.toBe(reversed);
  expect(select([{ ...plugin, locale: "fr", lifetime: new AbortController() }])).not.toBe(
    translated,
  );
  plugin.timelineTransformers.splice(0);
  expect(select([plugin])).toBeUndefined();
  expect(projectPluginTimelineItems(rows, undefined)).toBe(rows);
});

it("preserves unmatched rows around hidden and expanded rows", () => {
  const { plugin } = fixture();
  const select = createTimelineSelector("a");
  const transform = select([plugin])!;
  expect(transform.accepts?.("reasoning")).toBe(true);
  expect(transform.accepts?.("assistant_message")).toBe(false);
  const message = {
    kind: "assistant_message" as const,
    id: "m",
    text: "keep",
    timestamp: new Date(0),
  };
  const second = { ...message, id: "n" };
  const third = { ...message, id: "o" };
  const item = { type: "plugin" as const, kind: "one", version: 1, data: {}, pluginId: "chat" };
  const run = vi.fn(({ sourceId }: { sourceId: string }) =>
    sourceId === "0"
      ? []
      : [
          { ...item, id: "a" },
          { ...item, id: "b" },
        ],
  );
  const result = projectPluginTimelineItems(
    [message, rows[0]!, second, rows[1]!, third],
    Object.assign(run, { accepts: transform.accepts }),
  );
  expect(run).toHaveBeenCalledTimes(2);
  expect(result.map((row) => row.kind)).toEqual([
    "assistant_message",
    "assistant_message",
    "plugin",
    "plugin",
    "assistant_message",
  ]);
  expect(result[0]).toBe(message);
  expect(result[1]).toBe(second);
  expect(result[4]).toBe(third);
});
