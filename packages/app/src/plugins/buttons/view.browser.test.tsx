import React from "react";
import { router } from "expo-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { openTestPluginScreen, type TestPluginScreen } from "@/plugins/testing-screen";
import { buildHostAgentDetailRoute } from "@/utils/host-routes";
import { installTestPlugins } from "../testing";
import { PluginComposerPills, PluginHeaderButtons } from "./view";

const HOST = "host-a";
const CLIENT_BUNDLE = `(function(require) {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
  function Details({ navigation }) {
    return React.createElement(
      Pressable,
      { accessibilityRole: "button", onPress: () => navigation.openAgent({ agentId: "agent-2" }) },
      React.createElement(Text, null, "Open agent"),
    );
  }
  return { default: function(plugin) {
    plugin.addHeaderButton({
      id: "details",
      workspaceId: "workspace-1",
      button: { title: "Details", icon: "Inbox", behavior: { kind: "popover", Content: Details } },
    });
    return function() {};
  }};
})`;

let screen: TestPluginScreen;

beforeEach(async () => {
  screen = await openTestPluginScreen({ id: "buttons-plugin", clientBundle: CLIENT_BUNDLE }, HOST);
});

afterEach(() => {
  screen.close();
  vi.restoreAllMocks();
});

it("passes navigation to a button's popover and closes it after navigating", async () => {
  const navigate = vi.spyOn(router, "navigate").mockImplementation(() => undefined);
  screen.render(<PluginHeaderButtons serverId={HOST} workspaceId="workspace-1" />);
  await page.getByRole("button", { name: "Details" }).click();

  await page.getByRole("button", { name: "Open agent" }).click();

  expect(navigate).toHaveBeenCalledWith(buildHostAgentDetailRoute(HOST, "agent-2"));
  await expect.element(page.getByText("Open agent")).not.toBeInTheDocument();
});

it("keeps a standalone tool inside the padded desktop Pill Hub", async () => {
  const clientBundle = `(function(require) {
    const { createElement: h } = require("react");
    const { View, ScrollView, Switch } = require("react-native");
    function Content() {
      return h(View, { style: { width: 416, paddingHorizontal: 12 } },
        h(ScrollView, null, h(View, { style: { width: 420, alignItems: "flex-end" } },
          h(Switch, { accessibilityLabel: "Tool option" }))));
    }
    return { default: function(plugin) {
      plugin.addComposerPill({
        id: "tools", workspaceId: "workspace-1", agentId: "a",
        button: { title: "Tools", label: "Tools", icon: "LayoutGrid", behavior: { kind: "popover", Content } }
      });
      return function() {};
    }};
  })`;
  installTestPlugins([{ id: "pill-hub", clientBundle }], HOST);
  screen.render(
    <PluginComposerPills serverId={HOST} workspaceId="workspace-1" agentId="a" compact={false} />,
  );
  await page.getByRole("button", { name: "Tools" }).click();
  const control = page.getByRole("switch", { name: "Tool option" });
  await expect.element(control).toBeVisible();
  const hub = page.getByTestId("paseo-pill-hub").element().getBoundingClientRect();
  expect(control.element().getBoundingClientRect().right).toBeLessThanOrEqual(hub.right - 12);
});
