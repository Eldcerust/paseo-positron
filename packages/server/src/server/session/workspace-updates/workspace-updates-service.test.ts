import { createPersistedWorkspaceRecord } from "../../workspace-registry.js";
import { expect, test, vi } from "vitest";
import { DirectorySyncService } from "../../directory-sync/index.js";
import type { SessionOutboundMessage, WorkspaceDescriptorPayload } from "../../messages.js";
import { createTestLogger } from "../../../test-utils/test-logger.js";
import { SessionDelivery, type OwnedSubscription } from "../owned-subscriptions/index.js";
import { createWorkspaceUpdatesService } from "./workspace-updates-service.js";

function workspace(
  id: string,
  overrides: Partial<WorkspaceDescriptorPayload> = {},
): WorkspaceDescriptorPayload {
  return {
    id,
    projectId: "project",
    projectDisplayName: "project",
    projectRootPath: "/repo",
    projectKind: "git",
    workspaceKind: "worktree",
    name: id,
    archivingAt: null,
    status: "done",
    statusEnteredAt: null,
    activityAt: "2026-03-01T12:00:00.000Z",
    diffStat: null,
    scripts: [],
    ...overrides,
  };
}

const emptyProject = {
  projectId: "project",
  projectDisplayName: "project",
  projectRootPath: "/repo",
  projectKind: "git",
} as const;

async function observeWorkspaces() {
  const sent: SessionOutboundMessage[] = [];
  const delivery = new SessionDelivery((_source, message) => {
    sent.push(message);
  });
  const source = {};
  delivery.attach(source, true);
  let owner!: OwnedSubscription;
  await delivery.request(source, { type: "ping", requestId: "subscribe" }, async () => {
    owner = delivery.begin("workspaces", undefined, () => {});
  });

  const current = new Map<string, WorkspaceDescriptorPayload>();
  const active: ReturnType<typeof createPersistedWorkspaceRecord>[] = [];
  const forgotten: string[] = [];
  const archived = new Map<string, ReturnType<typeof createPersistedWorkspaceRecord>>();
  const listActive = vi.fn(async () => active);
  const service = createWorkspaceUpdatesService({
    workspaceRegistry: {
      get: async (id) => archived.get(id) ?? null,
      listActive,
      isBroadcastDeferred: (id) => id === "deferred",
    },
    workspaceDirectory: {
      matchesFilter: () => true,
      listEmptyProjects: async () => [emptyProject],
    },
    describeWorkspaces: async () => current,
    directorySync: new DirectorySyncService(),
    observation: {
      forgetWorkspace: (id) => {
        forgotten.push(id);
      },
      recordDescriptorState: () => {},
      onDescriptorUpsert: () => {},
      onDescriptorRemoved: () => {},
    },
    supportsProjectless: () => true,
    runForSource: (from, run) => delivery.forSource(from, run),
    emit: () => {},
    logger: createTestLogger(),
  });
  const subscription = service.subscribe({ owner, filter: {}, syncEnabled: false });
  return {
    delivery,
    listActive,
    service,
    owner,
    subscription,
    current,
    sent,
    active,
    forgotten,
    archived,
  };
}

test("going live releases only the held updates that are newer than the snapshot", async () => {
  const { service, owner, subscription, current, sent } = await observeWorkspaces();
  subscription.seed({
    workspaces: [workspace("stale"), workspace("changed")],
    emptyProjects: [],
  });

  // Both are described while the observer is still waiting for its snapshot response.
  current.set("stale", workspace("stale", { activityAt: "2026-03-01T11:00:00.000Z" }));
  current.set("changed", workspace("changed", { status: "running" }));
  await service.emitForWorkspaceIds(["stale", "changed"]);
  expect(sent).toEqual([]);

  subscription.goLive();

  expect(sent).toEqual([
    {
      type: "workspace_update",
      payload: {
        kind: "upsert",
        workspace: current.get("changed"),
        subscriptionId: owner.id,
      },
    },
  ]);
});

test("project removal forgets active and archived workspaces once and only emits visible removals", async () => {
  const { service, subscription, owner, sent, active, forgotten, archived } =
    await observeWorkspaces();
  const record = (id: string) =>
    createPersistedWorkspaceRecord({
      workspaceId: id,
      projectId: "project",
      projectKey: "repo:project",
      kind: "local_checkout",
      cwd: "/repo/" + id,
      displayName: id,
      createdAt: "2026-03-01T12:00:00.000Z",
      updatedAt: "2026-03-01T12:00:00.000Z",
    });
  subscription.seed({
    workspaces: [
      workspace("visible"),
      workspace("archived"),
      workspace("other", { projectId: "other" }),
    ],
    emptyProjects: [],
  });
  subscription.goLive();
  archived.set("archived", record("archived"));
  await service.emitForWorkspaceIds(["archived"]);
  expect(sent[0]).toMatchObject({
    type: "workspace_update",
    payload: { kind: "remove", emptyProject: { projectId: "project" } },
  });
  sent.length = 0;
  active.push(record("visible"), record("hidden"), record("deferred"));
  await service.applyProjectMutation({ kind: "remove", projectId: "project", project: null });
  expect(forgotten).toEqual(["visible", "hidden", "archived"]);
  await vi.waitFor(() =>
    expect(sent).toEqual(
      ["visible", "archived"].map((id) => ({
        type: "workspace_update",
        payload: { kind: "remove", id, removedProjectId: "project", subscriptionId: owner.id },
      })),
    ),
  );
});

test("project removal addresses a visible empty project once without a workspace", async () => {
  const { service, subscription, sent, owner, forgotten } = await observeWorkspaces();
  subscription.seed({ workspaces: [], emptyProjects: [emptyProject] });
  subscription.goLive();
  const removal = { kind: "remove", projectId: "project", project: null } as const;
  await service.applyProjectMutation(removal);
  await service.applyProjectMutation(removal);
  expect(forgotten).toEqual([]);
  expect(sent).toEqual([
    {
      type: "workspace_update",
      payload: {
        kind: "remove",
        id: "project",
        removedProjectId: "project",
        subscriptionId: owner.id,
      },
    },
  ]);
});

test("project mutations share a scan but keep subscriber histories separate", async () => {
  const { service, delivery, listActive, subscription, owner, sent } = await observeWorkspaces();
  const source = {};
  delivery.attach(source, true);
  let second!: OwnedSubscription;
  await delivery.request(source, { type: "ping", requestId: "second" }, async () => {
    second = delivery.begin("workspaces", undefined, () => {});
  });
  subscription.seed({
    workspaces: [workspace("first"), workspace("remaining", { projectId: "other" })],
    emptyProjects: [],
  });
  const other = service.subscribe({ owner: second, filter: {}, syncEnabled: false });
  other.seed({
    workspaces: [workspace("second"), workspace("first", { projectId: "other" })],
    emptyProjects: [],
  });
  subscription.goLive();
  other.goLive();
  const snapshot = service.listSubscribedWorkspaces();
  expect(snapshot.map(({ id, projectId }) => [id, projectId])).toEqual([
    ["first", "project"],
    ["remaining", "other"],
    ["second", "project"],
    ["first", "other"],
  ]);
  const mutation = { kind: "remove", projectId: "project", project: null } as const;
  await service.applyProjectMutation(mutation);
  await vi.waitFor(() => expect(sent).toHaveLength(2));
  expect(sent).toMatchObject([
    { payload: { kind: "remove", id: "first", subscriptionId: owner.id } },
    { payload: { kind: "remove", id: "second", subscriptionId: second.id } },
  ]);
  expect(listActive).toHaveBeenCalledTimes(1);
  await service.applyProjectMutation(mutation);
  expect(listActive).toHaveBeenCalledTimes(2);
  listActive.mockRejectedValueOnce(new Error("transient registry failure"));
  await service.applyProjectMutation(mutation);
  expect(listActive).toHaveBeenCalledTimes(4);
  service.unsubscribe(owner.id);
  service.unsubscribe(second.id);
  expect(service.listSubscribedWorkspaces()).toEqual([]);
  expect(snapshot).toHaveLength(4);
  await service.applyProjectMutation(mutation);
  expect(listActive).toHaveBeenCalledTimes(4);
});

test("empty live subscriptions skip removal scans while bootstrap still checks the registry", async () => {
  const { service, subscription, listActive, sent, forgotten } = await observeWorkspaces();
  const removal = { kind: "remove", projectId: "project", project: null } as const;
  const pending = service.applyProjectMutation(removal);
  subscription.seed({ workspaces: [workspace("initial")], emptyProjects: [] });
  await pending;
  subscription.goLive();
  await vi.waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ payload: { kind: "remove", id: "initial" } });
  expect(listActive).toHaveBeenCalledTimes(1);
  expect(forgotten).toEqual(["initial"]);

  const empty = await observeWorkspaces();
  empty.subscription.seed({ workspaces: [], emptyProjects: [] });
  empty.subscription.goLive();
  await empty.service.applyProjectMutation(removal);
  expect(empty.listActive).not.toHaveBeenCalled();
  expect(empty.sent).toEqual([]);
});

test.each([1, 4])("plain removals release history for %i workspace(s)", async (size) => {
  const { service, subscription, sent, current, listActive } = await observeWorkspaces();
  const rows = Array.from({ length: size }, (_, index) => workspace("row-" + index));
  const ids = rows.map((row) => row.id);
  subscription.seed({ workspaces: rows, emptyProjects: [] });
  subscription.goLive();

  await service.emitForWorkspaceIds(ids);
  await vi.waitFor(() => expect(sent).toHaveLength(size));
  await service.emitForWorkspaceIds(ids);
  expect(sent).toHaveLength(size);
  expect(service.listSubscribedWorkspaces()).toEqual([]);
  await service.applyProjectMutation({ kind: "remove", projectId: "project", project: null });
  expect(listActive).not.toHaveBeenCalled();

  current.set(rows[0].id, rows[0]);
  await service.emitForWorkspaceIds([rows[0].id]);
  current.clear();
  await service.emitForWorkspaceIds([rows[0].id]);
  expect(sent.slice(size)).toMatchObject([
    { payload: { kind: "upsert", workspace: { id: rows[0].id } } },
    { payload: { kind: "remove", id: rows[0].id } },
  ]);
});
