export const iosBridge = (globalThis as typeof globalThis & {
  __TAURI_INTERNALS__?: {
    invoke<T>(name: string, args?: Record<string, unknown>): Promise<T>;
  };
}).__TAURI_INTERNALS__;

export function subscribeIosActivity(update: (active: boolean) => void) {
  if (!iosBridge || typeof window === "undefined") return () => {};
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
