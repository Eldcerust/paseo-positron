import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { View } from "react-native";
import { expect, it } from "vitest";
import { useExplorerGeometry } from "./geometry.web";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function Panel({ top, side }: { top: number; side: number }) {
  const geometry = useExplorerGeometry({
    width: 390, containerWidth: 390, overlay: true, resizeEnabled: false,
    insets: { top, left: side, right: side, bottom: 34 }, onResize: () => {},
  });
  return <View style={geometry.panelStyle}><View testID="tab-bar" style={{ height: 44 }} /></View>;
}

it("keeps explorer tabs clear of status bar and landscape cutouts on rotation", async () => {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;inset:0;width:390px";
  document.body.append(host);
  const root = createRoot(host);
  try {
    for (const [top, side, y] of [[59, 0, 67], [0, 59, 0], [47, 0, 55], [0, 0, 0]]) {
      await act(async () => root.render(<Panel top={top} side={side} />));
      const rect = host.querySelector('[data-testid="tab-bar"]')!.getBoundingClientRect();
      expect([rect.top, rect.left, rect.right]).toEqual([y, side, 390 - side]);
    }
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
