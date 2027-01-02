import React from "react";
import { expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { openTestPluginScreen } from "@/plugins/testing-screen";
import { PluginComposerPills } from "./view";

vi.mock("@/utils/ios-bridge", async (load) => ({
  ...(await load<typeof import("@/utils/ios-bridge")>()),
  mobileBridge: {},
}));

it("opens the registered Tools popover and keeps a recovery menu for chats without a registration", async () => {
  const screen = await openTestPluginScreen(
    {
      id: "pill-hub",
      clientBundle: `(function(require) {
      const React = require("react");
      const { Text } = require("react-native");
      return { default: function(plugin) {
        plugin.addComposerPill({
          id: "tools", agentId: "one", workspaceId: "workspace",
          button: { title: "Tools", label: "Tools", icon: "LayoutGrid",
            behavior: { kind: "popover", Content: props => React.createElement(Text, null, "Hub for " + props.agentId) }
          }
        });
        return function() {};
      }};
    })`,
    },
    "host",
  );
  const render = (agentId: string) =>
    screen.render(
      <PluginComposerPills
        compact
        hubOnly
        serverId="host"
        workspaceId="workspace"
        agentId={agentId}
      />,
    );
  try {
    render("one");
    await page.getByRole("button", { name: "Tools" }).click();
    await expect.element(page.getByText("Hub for one")).toBeVisible();
    render("two");
    await page.getByRole("button", { name: "Tools" }).click();
    await expect.element(page.getByText("Reload")).toBeVisible();
    await expect.element(page.getByText("Hub for one")).not.toBeInTheDocument();
  } finally {
    screen.close();
  }
});
