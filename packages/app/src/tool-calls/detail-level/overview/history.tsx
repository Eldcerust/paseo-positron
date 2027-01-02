import { useMemo, useState, type ReactNode, Children } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { useTranslation } from "react-i18next";
import WrapText from "lucide-react-native/icons/text-wrap";
import Brain from "lucide-react-native/icons/brain";
import { resolveToolCallIcon } from "@/utils/tool-call-icon";
import { buildToolCallPresentation } from "../../presentation";
import { describeToolCall, type GroupableItem } from "../grouping";

function historyRow(call: GroupableItem, index: number) {
  const base = { id: call.id, index };
  if (call.kind === "thought")
    return {
      ...base,
      category: "thought" as const,
      failed: false,
      text: call.text,
      icon: Brain,
      error: undefined,
      exit: undefined,
    };
  const d = describeToolCall(call);
  const p = buildToolCallPresentation({ ...d, toolName: d.name, resolveIcon: resolveToolCallIcon });
  const detail = d.detail;
  const category = d.mcp
    ? "mcp"
    : detail.type === "shell"
      ? "command"
      : detail.type === "search" || /web_search$/.test(d.name)
        ? "search"
        : detail.type === "read"
          ? "read"
          : detail.type === "edit" || detail.type === "write"
            ? "edit"
            : "other";
  const exit = detail.type === "shell" ? detail.exitCode : undefined;
  return {
    ...base,
    category,
    failed: d.status === "failed" || Boolean(exit),
    text: detail.type === "shell" ? detail.command : p.summary || p.displayName,
    icon: p.icon,
    error: p.errorText,
    exit,
  } as const;
}

export function ToolHistory({
  calls,
  children,
}: {
  calls: readonly GroupableItem[];
  children: ReactNode;
}) {
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  const labels = {
    all: t("toolHistory.all"),
    failed: t("toolHistory.failed"),
    command: t("toolHistory.command"),
    search: t("toolHistory.search"),
    mcp: "MCP",
    thought: t("toolHistory.thought"),
    read: t("toolHistory.read"),
    edit: t("toolHistory.edit"),
    other: t("toolHistory.other"),
  };
  const [filter, setFilter] = useState("all");
  const [size, setSize] = useState(13);
  const [wrap, setWrap] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const rows = useMemo(() => calls.map(historyRow), [calls]);
  const details = Children.toArray(children);
  const counts = new Map<string, number>([
    ["all", rows.length],
    ["failed", 0],
  ]);
  for (const row of rows) {
    counts.set(row.category, (counts.get(row.category) ?? 0) + 1);
    if (row.failed) counts.set("failed", (counts.get("failed") ?? 0) + 1);
  }
  const active = counts.get(filter) ? filter : "all";
  return (
    <>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("toolHistory.wrap")}
          accessibilityState={{ selected: wrap }}
          style={styles.control}
          onPress={() => setWrap(!wrap)}
        >
          <WrapText
            size={18}
            color={wrap ? theme.colors.foreground : theme.colors.foregroundMuted}
          />
        </Pressable>
        <Pressable
          style={styles.control}
          accessibilityRole="button"
          disabled={size <= 10}
          onPress={() => setSize(size - 1)}
        >
          <Text style={styles.text}>A−</Text>
        </Pressable>
        <Text style={styles.text}>{size}</Text>
        <Pressable
          style={styles.control}
          accessibilityRole="button"
          disabled={size >= 22}
          onPress={() => setSize(size + 1)}
        >
          <Text style={styles.text}>A+</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        style={styles.filters}
        contentContainerStyle={styles.strip}
        showsHorizontalScrollIndicator={false}
      >
        {Object.entries(labels).map(([key, label]) =>
          counts.get(key) ? (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: active === key }}
              onPress={() => setFilter(key)}
              style={[styles.chip, active === key && styles.selected]}
            >
              <Text style={styles.text}>
                {label} {counts.get(key)}
              </Text>
            </Pressable>
          ) : null,
        )}
      </ScrollView>
      <BottomSheetScrollView style={styles.list}>
        {rows.map(({ id, index, category, failed, text, icon: Icon, error, exit }) => {
          if (active !== "all" && !(active === "failed" ? failed : category === active))
            return null;
          return (
            <View key={id} style={index % 2 ? styles.stripe : undefined}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: opened === id }}
                onPress={() => setOpened(opened === id ? null : id)}
                style={styles.row}
              >
                <Text style={[styles.text, styles.number]}>{index + 1}</Text>
                <Icon
                  size={14}
                  color={failed ? theme.colors.destructive : theme.colors.foregroundMuted}
                />
                <View style={styles.body}>
                  <Text
                    numberOfLines={wrap ? undefined : 1}
                    style={[styles.text, styles.mono, { fontSize: size }]}
                  >
                    {text}
                  </Text>
                  {failed && error ? (
                    <Text
                      numberOfLines={wrap ? undefined : 1}
                      style={[styles.text, styles.mono, { fontSize: size }]}
                    >
                      {error}
                    </Text>
                  ) : null}
                </View>
                {failed ? <Text style={styles.error}>× {exit || ""}</Text> : null}
              </Pressable>
              {opened === id ? details[index] : null}
            </View>
          );
        })}
      </BottomSheetScrollView>
    </>
  );
}
const styles = StyleSheet.create((theme) => ({
  controls: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, gap: 5 },
  control: { height: 44, minWidth: 42, alignItems: "center", justifyContent: "center" },
  text: { color: theme.colors.foregroundMuted, fontSize: 14 },
  filters: {
    flexGrow: 0,
    flexShrink: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  strip: { paddingHorizontal: 16, paddingVertical: 6, gap: 5 },
  chip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    minHeight: 30,
    justifyContent: "center",
  },
  selected: { backgroundColor: theme.colors.surface2 },
  list: { flex: 1, minHeight: 0, paddingTop: 8 },
  stripe: { backgroundColor: theme.colors.surface2 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 8,
    minHeight: 36,
  },
  number: { width: 20, textAlign: "right", fontSize: 11 },
  body: { flex: 1, minWidth: 0, gap: 5 },
  mono: { fontFamily: theme.fontFamily.mono },
  error: { color: theme.colors.destructive, fontSize: 13 },
}));
