import { useMemo, useSyncExternalStore } from "react";
import { pluginRegistry } from "../registry";
import { createTimelineSelector } from "./selector";

export type { InstalledPluginTimelineItem, TimelineItemTransform } from "./model";
export { PluginTimelineItemView } from "./view";

export function useInstalledTimelineTransform(serverId: string) {
  const getSnapshot = useMemo(() => {
    const select = createTimelineSelector(serverId);
    let last: ReturnType<typeof pluginRegistry.getSnapshot> | undefined;
    let value: ReturnType<typeof select>;
    return () => {
      const installed = pluginRegistry.getSnapshot();
      if (last !== installed) {
        value = select(installed);
        last = installed;
      }
      return value;
    };
  }, [serverId]);
  return useSyncExternalStore(pluginRegistry.subscribe, getSnapshot, getSnapshot);
}
