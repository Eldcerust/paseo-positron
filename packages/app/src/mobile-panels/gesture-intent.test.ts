import { describe, expect, it } from "vitest";

import { isTouchInBottomSafeArea, resolveMobilePanelGestureIntent } from "./gesture-intent";

describe("mobile panel gesture intent", () => {
  it("rejects a pending swipe when presentation changes before activation", () => {
    expect(
      resolveMobilePanelGestureIntent({
        enabled: false,
        deltaX: 40,
        deltaY: 2,
        direction: 1,
        openGesturesBlocked: false,
        openEdge: null,
      }),
    ).toBe("fail");
  });

  it("blocks both panel-opening directions while the active surface owns horizontal dragging", () => {
    expect([
      resolveMobilePanelGestureIntent({
        enabled: true,
        deltaX: 40,
        deltaY: 2,
        direction: 1,
        openGesturesBlocked: true,
        openEdge: null,
      }),
      resolveMobilePanelGestureIntent({
        enabled: true,
        deltaX: -40,
        deltaY: 2,
        direction: -1,
        openGesturesBlocked: true,
        openEdge: null,
      }),
    ]).toEqual(["fail", "fail"]);
  });

  it("keeps ordinary horizontal panel gestures available when unblocked", () => {
    expect([
      resolveMobilePanelGestureIntent({
        enabled: true,
        deltaX: 40,
        deltaY: 2,
        direction: 1,
        openGesturesBlocked: false,
        openEdge: null,
      }),
      resolveMobilePanelGestureIntent({
        enabled: true,
        deltaX: -40,
        deltaY: 2,
        direction: -1,
        openGesturesBlocked: false,
        openEdge: null,
      }),
    ]).toEqual(["activate", "activate"]);
  });

  it("opens phone web drawers only from the edge they slide in from", () => {
    const swipe = { deltaY: 2, openGesturesBlocked: false };
    expect([
      resolveMobilePanelGestureIntent({
        enabled: true,
        ...swipe,
        deltaX: 40,
        direction: 1,
        openEdge: { startX: 200, windowWidth: 400 },
      }),
      resolveMobilePanelGestureIntent({
        enabled: true,
        ...swipe,
        deltaX: 40,
        direction: 1,
        openEdge: { startX: 12, windowWidth: 400 },
      }),
      resolveMobilePanelGestureIntent({
        enabled: true,
        ...swipe,
        deltaX: -40,
        direction: -1,
        openEdge: { startX: 200, windowWidth: 400 },
      }),
      resolveMobilePanelGestureIntent({
        enabled: true,
        ...swipe,
        deltaX: -40,
        direction: -1,
        openEdge: { startX: 388, windowWidth: 400 },
      }),
    ]).toEqual(["fail", "activate", "fail", "activate"]);
  });

  it("opens from anywhere when the layout does not require an edge start", () => {
    expect(
      resolveMobilePanelGestureIntent({
        enabled: true,
        deltaX: 40,
        deltaY: 2,
        direction: 1,
        openGesturesBlocked: false,
        openEdge: null,
      }),
    ).toBe("activate");
  });

  it("identifies touches starting inside the bottom safe-area home indicator strip", () => {
    expect(isTouchInBottomSafeArea({ startY: 840, windowHeight: 874, bottomInset: 34 })).toBe(true);
    expect(isTouchInBottomSafeArea({ startY: 865, windowHeight: 874, bottomInset: 34 })).toBe(true);
    expect(isTouchInBottomSafeArea({ startY: 839.5, windowHeight: 874, bottomInset: 34 })).toBe(
      false,
    );
    expect(isTouchInBottomSafeArea({ startY: 870, windowHeight: 874, bottomInset: 0 })).toBe(false);
    expect(isTouchInBottomSafeArea({ startY: 0, windowHeight: 0, bottomInset: 34 })).toBe(false);
  });
});

it("allows a right swipe from the left half while preserving vertical scroll and blocked surfaces", () => {
  const intent = (startX: number, deltaY: number, openGesturesBlocked = false) =>
    resolveMobilePanelGestureIntent({
      enabled: true, deltaX: 28, deltaY, direction: 1, openGesturesBlocked,
      openEdge: { startX, windowWidth: 390, width: 195 },
    });
  expect(intent(160, 4)).toBe("activate");
  expect(intent(160, 40)).toBe("fail");
  expect(intent(160, 4, true)).toBe("fail");
  expect(intent(220, 4)).toBe("fail");
});
