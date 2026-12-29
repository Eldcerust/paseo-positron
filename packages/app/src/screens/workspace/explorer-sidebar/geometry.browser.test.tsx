import React, { act, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { View } from "react-native";
import { expect, it } from "vitest";
import { resolveContentArea } from "@/shell-layout/viewport-model";
import { explorerOverlayPaddingTop } from "./explorer-insets";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const tabStyle = { height: 44 };

function Panel({ top, side }: { top: number; side: number }) {
  const { x, width } = resolveContentArea({
    width: 390,
    safeArea: { top, left: side, right: side, bottom: 34 },
  });
  const panelStyle = useMemo(
    () => ({ left: x, width, paddingTop: explorerOverlayPaddingTop(top, false) }),
    [x, width, top],
  );
  return (
    <View style={panelStyle}>
      <View testID="tab-bar" style={tabStyle} />
    </View>
  );
}

it("keeps explorer tabs clear of status bar and landscape cutouts on rotation", async () => {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;inset:0;width:390px";
  document.body.append(host);
  const root = createRoot(host);
  try {
    for (const [top, side, y] of [
      [59, 0, 67],
      [0, 59, 0],
      [47, 0, 55],
      [0, 0, 0],
    ]) {
      await act(async () => root.render(<Panel top={top} side={side} />));
      const rect = host.querySelector('[data-testid="tab-bar"]')!.getBoundingClientRect();
      expect([rect.top, rect.left, rect.right]).toEqual([y, side, 390 - side]);
    }
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
