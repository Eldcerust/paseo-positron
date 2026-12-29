// Desktop Tauri also exposes IPC, but only the mobile shell registers these commands.
export function getMobileBridge() {
  const host = globalThis as typeof globalThis & {
    __PASEO_MOBILE__?: boolean;
    __TAURI_INTERNALS__?: {
      invoke<T>(name: string, args?: Record<string, unknown>): Promise<T>;
    };
  };
  return host.__PASEO_MOBILE__ ? host.__TAURI_INTERNALS__ : undefined;
}

export const mobileBridge = getMobileBridge();

export const iosBridge = (globalThis as typeof globalThis & { __PASEO_ANDROID__?: boolean })
  .__PASEO_ANDROID__
  ? undefined
  : mobileBridge;

export function subscribeIosActivity(update: (active: boolean) => void) {
  if (!mobileBridge || typeof window === "undefined") return () => {};
  const activity = (event: Event) => update((event as CustomEvent<boolean>).detail);
  const online = () => {
    if (!document.hidden) update(true);
  };
  const restored = (event: PageTransitionEvent) => {
    if (event.persisted) online();
  };
  window.addEventListener("paseo-ios-active", activity);
  window.addEventListener("online", online);
  window.addEventListener("pageshow", restored);
  return () => {
    window.removeEventListener("paseo-ios-active", activity);
    window.removeEventListener("online", online);
    window.removeEventListener("pageshow", restored);
  };
}
