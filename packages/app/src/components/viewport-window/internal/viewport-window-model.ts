import { flushSync } from "react-dom";
import {
  computeReach,
  createViewportWindowCore,
  type CellBounds,
  type ViewportWindowCellRegistry,
} from "./viewport-window-core";

export interface ViewportWindowModel extends ViewportWindowCellRegistry<HTMLElement> {
  attachViewport: (viewport: HTMLElement) => () => void;
  notifyContentLayout: () => void;
}

/**
 * Web DOM host adapter for `ViewportWindow`.
 *
 * Measure on layout changes and reuse content coordinates when only the scroll offset
 * changes. Measure immediately when a cell appears or the viewport grows or becomes
 * visible, so the next paint has no empty space.
 *
 * An IntersectionObserver would replace most of this, but while one is observing, Chromium runs a
 * main-thread frame for every step of a running indicator, and those run for whole agent turns.
 */
export function createViewportWindowModel(): ViewportWindowModel {
  let viewport: HTMLElement | null = null;
  let sizes: ResizeObserver | null = null;
  let scheduledUpdate = 0;
  let measuredScrollTop = 0;
  let scrollThreshold = 0;

  // Keep positions relative to the scrolling content. A scroll moves the viewport,
  // while layout, reordering and resize invalidate the positions themselves.
  let positions = new WeakMap<HTMLElement, CellBounds>();
  const core = createViewportWindowCore<HTMLElement, number>({
    measureReach() {
      if (!viewport) return null;
      const height = viewport.clientHeight;
      const reach = computeReach(viewport.scrollTop, height);
      return reach && { ...reach, retain: height };
    },
    beginMeasurePass() {
      return viewport ? viewport.getBoundingClientRect().top - viewport.scrollTop : null;
    },
    measureCell(node, origin) {
      const cached = positions.get(node);
      if (cached) return cached;
      const rect = node.getBoundingClientRect();
      const bounds = { top: rect.top - origin, bottom: rect.bottom - origin, height: rect.height };
      positions.set(node, bounds);
      return bounds;
    },
    isNodeFocused(node) {
      return node.contains(document.activeElement);
    },
    onCellAttach(node) {
      sizes?.observe(node);
    },
    onCellDetach(node) {
      positions.delete(node);
      sizes?.unobserve(node);
    },
  });

  function update(): void {
    scheduledUpdate = 0;
    if (!viewport) return;
    measuredScrollTop = viewport.scrollTop;
    // The window extends a full viewport past each edge. Keep at least 7/8 of
    // that buffer for a fling without measuring every row for each pixel moved.
    scrollThreshold = viewport.clientHeight / 8;
    core.updateCells();
  }

  function scheduleUpdate(): void {
    if (!scheduledUpdate) scheduledUpdate = requestAnimationFrame(update);
  }

  function invalidateLayout(): void {
    positions = new WeakMap();
    scheduleUpdate();
  }

  function handleScroll(): void {
    if (scheduledUpdate || !viewport) return;
    if (Math.abs(viewport.scrollTop - measuredScrollTop) >= scrollThreshold) scheduleUpdate();
  }

  function handleSizes(entries: ResizeObserverEntry[]): void {
    positions = new WeakMap();
    const viewportEntry = entries.find((entry) => entry.target === viewport);
    // Resize callbacks run before paint, so committing here shows no empty frame.
    if (viewportEntry && viewportEntry.contentRect.height > 0) {
      cancelAnimationFrame(scheduledUpdate);
      flushSync(update);
    } else scheduleUpdate();
  }

  function attachViewport(node: HTMLElement): () => void {
    positions = new WeakMap();
    viewport = node;
    sizes = new ResizeObserver(handleSizes);
    sizes.observe(node);
    for (const cell of core.getAttachedNodes()) sizes.observe(cell);
    const changes = new MutationObserver(invalidateLayout);
    changes.observe(node, { childList: true, subtree: true });
    node.addEventListener("scroll", handleScroll, { passive: true });
    // Focus has reached its next element by the following frame.
    node.addEventListener("focusout", scheduleUpdate);
    update();

    return () => {
      cancelAnimationFrame(scheduledUpdate);
      scheduledUpdate = 0;
      node.removeEventListener("scroll", handleScroll);
      node.removeEventListener("focusout", scheduleUpdate);
      changes.disconnect();
      sizes?.disconnect();
      sizes = null;
      viewport = null;
    };
  }

  return { attachViewport, notifyContentLayout: invalidateLayout, createCell: core.createCell };
}
