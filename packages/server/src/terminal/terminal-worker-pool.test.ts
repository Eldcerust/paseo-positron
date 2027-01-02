import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createTerminalWorkerPool,
  type TerminalWorkerPool,
  type TerminalWorkerPoolMember,
} from "./terminal-worker-pool.js";
import type { DaemonTerminalManager } from "./worker-terminal-manager.js";

// A worker manager that answers requests already sent only when asked to wait for them.
function createFakeMember(): {
  member: TerminalWorkerPoolMember;
  answered: () => boolean;
  detached: () => boolean;
} {
  let answered = false;
  let detached = false;
  const manager = {
    listDirectories: () => ["/work"],
    getTerminal: () => undefined,
    subscribeTerminalsChanged: () => () => {},
    subscribeTerminalActivity: () => () => {},
    subscribeTerminalWorkspaceContributionChanged: () => () => {},
    async detach(options?: { afterPendingRequests?: boolean }) {
      await Promise.resolve();
      detached = true;
      if (options?.afterPendingRequests) answered = true;
    },
  } as unknown as DaemonTerminalManager;
  const member: TerminalWorkerPoolMember = {
    manager,
    workerPid: 1,
    exited: new Promise(() => {}),
    ready: async () => true,
    stopRecovery: () => {},
  };
  return { member, answered: () => answered, detached: () => detached };
}

const stops = [
  { stop: "closeTerminals", run: (pool: TerminalWorkerPool) => pool.closeTerminals() },
  { stop: "detach", run: (pool: TerminalWorkerPool) => pool.detach() },
];

// A pool with no worker yet, launching one that comes up only when the test says so.
function createLaunchingPool() {
  let finishStart!: (member: TerminalWorkerPoolMember) => void;
  const pool = createTerminalWorkerPool({
    current: null,
    draining: [],
    incompatible: null,
    startCurrent: () =>
      new Promise((resolve) => {
        finishStart = resolve;
      }),
    closeAll: async () => {},
  });
  void pool.launchWorker();
  return { pool, finishStart: (member: TerminalWorkerPoolMember) => finishStart(member) };
}

describe("createTerminalWorkerPool", () => {
  it("lets requests already sent get their answers before detaching, as the daemon manager promises", async () => {
    const current = createFakeMember();
    const draining = createFakeMember();
    const pool = createTerminalWorkerPool({
      current: current.member,
      draining: [draining.member],
      incompatible: null,
      closeAll: async () => {},
    });

    await pool.detach({ afterPendingRequests: true });

    expect(current.answered()).toBe(true);
    expect(draining.answered()).toBe(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(stops)("$stop waits for a start in flight and lets go of its worker", async ({ run }) => {
    const launched = createFakeMember();
    const { pool, finishStart } = createLaunchingPool();
    let stopped = false;
    const stopping = run(pool).then(() => {
      stopped = true;
      return undefined;
    });
    await new Promise(setImmediate);
    expect(stopped).toBe(false);

    finishStart(launched.member);
    await stopping;

    expect(launched.detached()).toBe(true);
  });

  it.each(stops)("$stop leaves a start behind after 5 s", async ({ run }) => {
    vi.useFakeTimers();
    const { pool } = createLaunchingPool();
    let stopped = false;
    void run(pool).then(() => {
      stopped = true;
      return undefined;
    });

    await vi.advanceTimersByTimeAsync(4_999);
    expect(stopped).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(stopped).toBe(true);
  });
});

describe("idle terminal worker retirement", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function setup() {
    vi.useFakeTimers();
    const current = createFakeMember();
    const replacement = createFakeMember();
    const manager = current.member.manager;
    let changed = () => {};
    let live = 0;
    let busy = false;
    manager.terminalSessionCount = () => live;
    manager.canReleaseIdleWorker = () => !busy && live === 0;
    manager.subscribeTerminalsChanged = (listener) => {
      changed = () => listener({ cwd: "/work", terminals: [] });
      return () => {};
    };
    const startCurrent = vi.fn(async () => replacement.member);
    const pool = createTerminalWorkerPool({
      current: current.member,
      draining: [],
      incompatible: null,
      idleTimeoutMs: 30000,
      startCurrent,
      closeAll: async () => {},
    });
    return {
      current,
      replacement,
      pool,
      startCurrent,
      setLive(count: number) {
        live = count;
        changed();
      },
      setBusy(value: boolean) {
        busy = value;
      },
    };
  }

  it("keeps a live terminal and restarts the grace period after a quick reopen", async () => {
    const { current, setLive, pool, startCurrent } = setup();
    await vi.advanceTimersByTimeAsync(29000);
    setLive(1);
    await vi.advanceTimersByTimeAsync(60000);
    expect(current.detached()).toBe(false);
    setLive(0);
    await vi.advanceTimersByTimeAsync(29999);
    expect(current.detached()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(current.answered()).toBe(true);
    await Promise.all([pool.launchWorker(), pool.launchWorker()]);
    expect(startCurrent).toHaveBeenCalledTimes(1);
  });

  it("waits for recovery or outstanding requests to finish", async () => {
    const { current, setBusy } = setup();
    setBusy(true);
    await vi.advanceTimersByTimeAsync(60000);
    expect(current.detached()).toBe(false);
    setBusy(false);
    await vi.advanceTimersByTimeAsync(30000);
    expect(current.detached()).toBe(true);
  });

  it("does not detach while create is awaiting a ready worker", async () => {
    const { current, pool, setLive } = setup();
    let ready!: (value: boolean) => void;
    current.member.ready = () =>
      new Promise((resolve) => {
        ready = resolve;
      });
    current.member.manager.createTerminal = async () => {
      throw new Error("create failed");
    };
    const creation = pool.createTerminal({ cwd: "/work", workspaceId: "workspace" });
    setLive(0);
    await vi.advanceTimersByTimeAsync(60000);
    expect(current.detached()).toBe(false);
    ready(true);
    await expect(creation).rejects.toThrow("create failed");
    await vi.advanceTimersByTimeAsync(30000);
    expect(current.detached()).toBe(true);
  });
});
