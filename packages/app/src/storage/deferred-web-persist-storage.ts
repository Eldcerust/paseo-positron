import type { PersistStorage, StorageValue } from "zustand/middleware";

const WRITE_DELAY_MS = 48;
// Splits and panel widths change every frame during a drag. Keep isolated edits fast
// and bound full layout serialization during a continuous resize.
const MIN_WRITE_INTERVAL_MS = 250;

/** Coalesces writes to one browser store and initiates the latest write on page exit. */
export function deferWebPersistWrites<State>(
  storage: PersistStorage<State>,
  page: Pick<EventTarget, "addEventListener" | "removeEventListener">,
): PersistStorage<State> {
  let pending: { name: string; value: StorageValue<State> } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active: Promise<unknown> | undefined;
  let reading = 0;
  let nextWriteAt = 0;

  function cancelScheduledWrite() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    page.removeEventListener("pagehide", flushOnPageExit);
  }

  function track(task: Promise<unknown>) {
    active = task;
    const finished = () => {
      if (active !== task) return;
      active = undefined;
      if (pending && timer === undefined && reading === 0) flushDeferred();
    };
    void task.then(finished, finished);
  }

  async function flush() {
    cancelScheduledWrite();
    const write = pending;
    pending = undefined;
    if (!write) return;
    nextWriteAt = performance.now() + MIN_WRITE_INTERVAL_MS;
    const previous = active;
    const task = Promise.resolve(storage.setItem(write.name, write.value));
    track(previous ? Promise.allSettled([previous, task]) : task);
    await task;
  }

  function flushOnPageExit() {
    void flush().catch((error: unknown) => console.warn("Failed to save deferred state", error));
  }

  function flushDeferred() {
    timer = undefined;
    if (!active) flushOnPageExit();
  }

  return {
    async getItem(name) {
      reading++;
      try {
        await active?.catch(() => undefined);
        await flush();
        return await storage.getItem(name);
      } finally {
        reading--;
      }
    },
    setItem(name, value) {
      if (reading > 0) return;
      pending = { name, value };
      if (timer !== undefined) return;
      page.addEventListener("pagehide", flushOnPageExit);
      timer = setTimeout(
        flushDeferred,
        Math.max(WRITE_DELAY_MS, Math.ceil(nextWriteAt - performance.now())),
      );
    },
    removeItem(name) {
      if (pending?.name === name) {
        pending = undefined;
        cancelScheduledWrite();
      }
      if (!active) return storage.removeItem(name);
      const task = active.catch(() => undefined).then(() => storage.removeItem(name));
      track(task);
      return task;
    },
  };
}
