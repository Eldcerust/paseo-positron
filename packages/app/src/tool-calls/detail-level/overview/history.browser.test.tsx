import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { it, expect, vi } from "vitest";
import { page } from "vitest/browser";
import { i18n } from "@/i18n/i18next";
import type { ToolCallItem } from "@/types/stream";
import { ToolHistory } from "./history";

vi.mock("@gorhom/bottom-sheet", async () => ({
  BottomSheetScrollView: (await import("react-native")).ScrollView,
}));

it("keeps call numbers and details when filtering failed commands", async () => {
  vi.stubGlobal("React", React);
  await i18n.changeLanguage("en");
  const container = document.body.appendChild(document.createElement("div"));
  container.style.cssText = "display:flex;flex-direction:column;width:390px;height:480px";
  const root = createRoot(container);
  const calls: ToolCallItem[] = ["pwd", "missing-file"].map((command, index) => ({
    id: command,
    kind: "tool_call",
    timestamp: new Date(),
    payload: {
      source: "agent",
      data: {
        provider: "codex",
        callId: command,
        name: "Bash",
        status: index ? "failed" : "completed",
        error: null,
        detail: { type: "shell", command, exitCode: index },
      },
    },
  }));
  try {
    act(() =>
      root.render(
        <ToolHistory calls={calls}>
          <div>First details</div>
          <div>Second details</div>
        </ToolHistory>,
      ),
    );
    await page.getByText("Failed 1").click();
    await expect.element(page.getByText("pwd")).not.toBeInTheDocument();
    await expect.element(page.getByText("2", { exact: true })).toBeVisible();
    await page.getByText("A+").click();
    await expect.element(page.getByText("14", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Wrap lines" }).click();
    await page.getByText("missing-file").click();
    await expect.element(page.getByText("Second details")).toBeVisible();
    await page.getByText("All 2").click();
    await expect.element(page.getByText("pwd")).toBeVisible();
  } finally {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
