import { expect, test } from "vitest";
import { VoiceAssistantWebSocketServer } from "./websocket-server.js";

test("persistent service sockets alone do not prevent startup memory reclamation", () => {
  const service = {},
    client = {},
    pending = {};
  const sessions = new Map<object, object>();
  const pendingConnections = new Map<object, object>();
  const pluginSockets = new WeakMap<object, { kind: string }>();
  const server = Object.assign(Object.create(VoiceAssistantWebSocketServer.prototype), {
    sessions,
    pendingConnections,
    pluginSockets,
  }) as VoiceAssistantWebSocketServer;
  expect(server.hasActiveClientSockets()).toBe(false);
  sessions.set(service, {});
  pluginSockets.set(service, { kind: "service" });
  expect(server.hasActiveClientSockets()).toBe(false);
  pendingConnections.set(pending, {});
  expect(server.hasActiveClientSockets()).toBe(true);
  pendingConnections.clear();
  sessions.set(client, {});
  expect(server.hasActiveClientSockets()).toBe(true);
  sessions.delete(client);
  expect(server.hasActiveClientSockets()).toBe(false);
});
