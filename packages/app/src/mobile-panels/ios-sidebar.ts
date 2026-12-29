interface Sidebar {
  begin(): number;
  move(revision: number, dx: number): void;
  finish(revision: number, open: boolean): void;
  cancel(revision: number): void;
}

export function bindSidebar(panel: Sidebar) {
  let drag: { x: number; y: number; time: number; dx: number; revision: number } | null = null;
  function reset() {
    if (drag && drag.revision >= 0) panel.cancel(drag.revision);
    drag = null;
  }
  function start(e: TouchEvent) {
    reset();
    if (e.touches.length !== 1 || !(e.target instanceof Element)) return;
    const t = e.touches[0];
    if (t.clientX > window.innerWidth / 2 || t.clientY > window.innerHeight - 32) return;
    const shell = e.target.closest('[data-testid="compact-shell"]');
    if (!shell || e.target.closest('input,textarea,[contenteditable=true],[role=slider],[role=dialog],[data-testid^="paseo-pill-hub"],[data-testid="composer-track-scroll"]')) return;
    for (let el: Element | null = e.target; el && el !== shell; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)
          && (el.scrollLeft > 0 || t.clientX > 32)) return;
    }
    drag = { x: t.clientX, y: t.clientY, time: e.timeStamp, dx: 0, revision: -1 };
  }
  function move(e: TouchEvent) {
    if (!drag) return;
    if (e.touches.length !== 1) return reset();
    const t = e.touches[0];
    const dx = t.clientX - drag.x;
    const dy = Math.abs(t.clientY - drag.y);
    if (drag.revision < 0) {
      if (dx < -6 || (dy > 6 && dy >= dx)) return reset();
      if (dx < 7 || dx < dy * 1.2) return;
      drag.revision = panel.begin();
      if (drag.revision < 0) return reset();
    }
    if (e.cancelable) e.preventDefault();
    drag.dx = dx;
    panel.move(drag.revision, dx);
  }
  function end(e: TouchEvent) {
    const d = drag;
    drag = null;
    if (!d || d.revision < 0) return;
    const dx = e.type === "touchend" && e.changedTouches.length
      ? e.changedTouches[0].clientX - d.x : d.dx;
    if (e.cancelable) e.preventDefault();
    panel.finish(d.revision, dx >= 32 || (dx >= 18 && e.timeStamp - d.time < 180));
  }
  window.addEventListener("touchstart", start, {capture:true, passive:true});
  window.addEventListener("touchmove", move, {capture:true, passive:false});
  window.addEventListener("touchend", end, {capture:true, passive:false});
  window.addEventListener("touchcancel", end, true);
  return () => {
    window.removeEventListener("touchstart", start, true);
    window.removeEventListener("touchmove", move, true);
    window.removeEventListener("touchend", end, true);
    window.removeEventListener("touchcancel", end, true);
    reset();
  };
}
