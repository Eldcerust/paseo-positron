import type { DesktopWindowBridge, DesktopWindowChromeMode } from "./host";

type ChromeWindow = Window & {
  __PASEO_WINDOW_MODE__?: DesktopWindowChromeMode;
  __TAURI_INTERNALS__?: {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  };
};

// The same web bundle can open in a browser. Only the native main window
// receives the mode marker and scoped window permissions from Tauri.
export function getTauriChrome(
  target: ChromeWindow | undefined = typeof window === "undefined" ? undefined : window,
) {
  const mode = target?.__PASEO_WINDOW_MODE__;
  const ipc = target?.__TAURI_INTERNALS__;
  if (!target || !mode || !ipc?.invoke) return null;

  const call = <T = void>(name: string, args?: Record<string, unknown>) =>
    ipc.invoke<T>(`plugin:window|${name}`, args);
  const bridge: DesktopWindowBridge = {
    minimize: () => call("minimize"),
    close: () => call("close"),
    toggleMaximize: () => call("toggle_maximize"),
    isMaximized: () => call<boolean>("is_maximized"),
    isFullscreen: () => call<boolean>("is_fullscreen"),
    setFullscreen: (value) => call("set_fullscreen", { value }),
    onResized(handler) {
      const listener = handler as EventListener;
      target.addEventListener("resize", listener);
      return () => target.removeEventListener("resize", listener);
    },
    async updateChrome({ backgroundColor }) {
      if (!backgroundColor || !/^#[0-9a-f]{6}$/i.test(backgroundColor)) return;
      const rgb = Number.parseInt(backgroundColor.slice(1), 16);
      await call("set_background_color", { value: [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255] });
    },
  };
  return { mode, bridge };
}
