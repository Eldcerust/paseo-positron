import { useCallback, useMemo, type ReactNode } from "react";
import { View } from "react-native";
import { ToolHistory } from "./history";
import type { GroupableItem } from "../grouping";
import Wrench from "lucide-react-native/icons/wrench";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import {
  type ContextBridge,
  SheetVisibleFrame,
  useIsolatedBottomSheetVisibility,
} from "@/components/ui/isolated-bottom-sheet-modal";
import { SheetHeaderView, type SheetHeader } from "@/components/adaptive-modal-sheet";
import { ToolCallSheetModal, useToolCallSheetContextBridge } from "@/components/tool-call-sheet";
import { useToolCallExpansionContextBridge } from "@/tool-calls/expansion-context";
import { ICON_SIZE, type Theme } from "@/styles/theme";

interface OverviewToolCallGroupSheetProps {
  calls: readonly GroupableItem[];
  visible: boolean;
  summary: string;
  children: ReactNode;
  onClose: () => void;
}

const SNAP_POINTS = ["55%", "95%"];
const ThemedWrench = withUnistyles(Wrench);
const foregroundMapping = (theme: Theme) => ({ color: theme.colors.foreground });
const headerIcon = <ThemedWrench size={ICON_SIZE.md} uniProps={foregroundMapping} />;

export function OverviewToolCallGroupSheet({
  calls,
  visible,
  summary,
  children,
  onClose,
}: OverviewToolCallGroupSheetProps) {
  const sheetContextBridge = useToolCallSheetContextBridge();
  const expansionContextBridge = useToolCallExpansionContextBridge();
  const contextBridge = useCallback<ContextBridge>(
    (content) => sheetContextBridge(expansionContextBridge(content)),
    [expansionContextBridge, sheetContextBridge],
  );
  const header = useMemo<SheetHeader>(
    () => ({ title: summary, titleTestID: "tool-call-group-sheet-summary", leading: headerIcon }),
    [summary],
  );
  const { sheetRef, handleSheetChange, handleSheetDismiss } = useIsolatedBottomSheetVisibility({
    visible,
    onClose,
  });

  return (
    <ToolCallSheetModal
      ref={sheetRef}
      contextBridge={contextBridge}
      snapPoints={SNAP_POINTS}
      index={0}
      enableDynamicSizing={false}
      onChange={handleSheetChange}
      onDismiss={handleSheetDismiss}
      backdropOpacity={0.44}
      enablePanDownToClose
    >
      <SheetVisibleFrame safeAreaInset="frame">
        <View style={styles.container} testID="tool-call-group-sheet">
          <SheetHeaderView
            header={header}
            onClose={onClose}
            closeTestID="tool-call-group-sheet-close"
          />
          {visible ? <ToolHistory calls={calls}>{children}</ToolHistory> : null}
        </View>
      </SheetVisibleFrame>
    </ToolCallSheetModal>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface1,
  },
}));
