import React, { useEffect, useState, type ReactNode } from "react";
import { Freeze } from "react-freeze";
import { useRetainedPanelActive } from "@/components/retained-panel";
import { useEnclosingPaneFocus } from "./pane-context";

const TAB_FREEZE_DELAY_MS = 1500;

/**
 * Web only: suspends a hidden chat so its subscribers stop rendering while the
 * model keeps streaming. DOM nodes have no Fabric ownership to lose, so
 * suspension is safe here; native keeps the subtree live (see the base file).
 */
export function RetainedChatContent({ children }: { children: ReactNode }) {
  const active = useRetainedPanelActive();
  const workspaceFocused = useEnclosingPaneFocus()?.isWorkspaceFocused;
  const [frozen, setFrozen] = useState(!active);
  // Visibility-gated work stops immediately. Keep layout effects attached briefly
  // so switching back to a recent tab avoids reconnecting the entire chat.
  useEffect(() => {
    if (active || !workspaceFocused) {
      setFrozen(!active);
      return;
    }
    if (frozen) return;
    const timer = window.setTimeout(() => setFrozen(true), TAB_FREEZE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [active, frozen, workspaceFocused]);
  return <Freeze freeze={!active && frozen}>{children}</Freeze>;
}
