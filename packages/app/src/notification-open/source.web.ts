import { iosBridge } from "../utils/ios-bridge";
import { WEB_NOTIFICATION_CLICK_EVENT } from "./model";
import type { NotificationOpenSource } from "./source";
import { isWeb } from "@/constants/platform";

export function createNotificationOpenSource(): NotificationOpenSource {
  let nextId = 0;
  async function takeLaunchTap() {
    const data = await iosBridge?.invoke<Record<string, unknown> | null>("take_ios_tap").catch(() => null);
    return data ? { id: `ios:${++nextId}`, data } : null;
  }
  return {
    subscribe(onTap) {
      if (!isWeb) return () => {};
      function receive(event: Event) {
        if (!(event instanceof CustomEvent)) return;
        event.preventDefault();
        onTap({ id: `web:${++nextId}`, data: event.detail?.data });
      }
      window.addEventListener(WEB_NOTIFICATION_CLICK_EVENT, receive);
      const tapped = async () => {
        const tap = await takeLaunchTap();
        if (tap) onTap(tap);
      };
      window.addEventListener("paseo-ios-tap", tapped);
      return () => {
        window.removeEventListener("paseo-ios-tap", tapped);
        window.removeEventListener(WEB_NOTIFICATION_CLICK_EVENT, receive);
      };
    },
    takeLaunchTap,
    acknowledge() {},
  };
}
