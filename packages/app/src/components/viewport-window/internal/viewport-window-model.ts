import { flushSync } from "react-dom";
import {
  computeReach,
  createViewportWindowCore,
  type ViewportWindowCellRegistry,
} from "./viewport-window-core";

export interface ViewportWindowModel extends ViewportWindowCellRegistry<HTMLElement> {
  attachViewport: (viewport: HTMLElement) => () => void;
  notifyContentLayout: () => void;
}

/**
 * Web DOM host adapter for `ViewportWindow`.
 *
 * Cells are measured on the next frame after layout changes or a scroll that consumes part
 * of the overscan. Measure immediately when a cell appears or the viewport grows or becomes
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

  const core = createViewportWindowCore<HTMLElement>({
    measureReach() {
      const bounds = viewport?.getBoundingClientRect();
      if (!bounds) return null;
      return computeReach(bounds.top, bounds.height);
    },
    measureCell(node) {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height };
    },
    isNodeFocused(node) {
      return node.contains(document.activeElement);
    },
    onCellAttach(node) {
      sizes?.observe(node);
    },
    onCellDetach(node) {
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

  function handleScroll(): void {
    if (scheduledUpdate || !viewport) return;
    if (Math.abs(viewport.scrollTop - measuredScrollTop) >= scrollThreshold) scheduleUpdate();
  }

  function handleSizes(entries: ResizeObserverEntry[]): void {
    const viewportEntry = entries.find((entry) => entry.target === viewport);
    // Resize callbacks run before paint, so committing here shows no empty frame.
    if (viewportEntry && viewportEntry.contentRect.height > 0) {
      cancelAnimationFrame(scheduledUpdate);
      flushSync(update);
    } else scheduleUpdate();
  }

  function attachViewport(node: HTMLElement): () => void {
    viewport = node;
    sizes = new ResizeObserver(handleSizes);
    sizes.observe(node);
    for (const cell of core.getAttachedNodes()) sizes.observe(cell);
    const changes = new MutationObserver(scheduleUpdate);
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

  return { attachViewport, notifyContentLayout: scheduleUpdate, createCell: core.createCell };
}
