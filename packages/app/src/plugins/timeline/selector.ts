import type { InstalledPlugin } from "../types";
import { transformTimelineItem, type TimelineItemTransform } from "./model";

// The history projection cache is keyed by transform identity. Registry publications
// also cover unrelated UI and other hosts, and recreate every plugin wrapper.
export function createTimelineSelector(serverId: string) {
  let previous: InstalledPlugin[] = [];
  let transform: TimelineItemTransform | undefined;
  return (installed: readonly InstalledPlugin[]) => {
    const active = installed.filter(
      (plugin) => plugin.serverId === serverId && plugin.timelineTransformers.length > 0,
    );
    if (
      active.length === previous.length &&
      active.every((plugin, i) => {
        const old = previous[i]!;
        return (
          plugin.id === old.id &&
          plugin.lifetime === old.lifetime &&
          plugin.locale === old.locale &&
          plugin.timelineTransformers.length === old.timelineTransformers.length &&
          plugin.timelineTransformers.every((item, j) => item === old.timelineTransformers[j])
        );
      })
    )
      return transform;

    // Registration mutates the arrays in place. Capture their order for this snapshot.
    const plugins = active.map((plugin) => ({
      ...plugin,
      timelineTransformers: plugin.timelineTransformers.slice(),
    }));
    previous = plugins;
    if (!plugins.length) {
      transform = undefined;
      return transform;
    }
    const types = new Set<string>();
    for (const plugin of plugins) {
      for (const entry of plugin.timelineTransformers) types.add(entry.query.itemType);
    }
    transform = (input) => transformTimelineItem({ ...input, plugins });
    transform.accepts = (type) => types.has(type);
    return transform;
  };
}
