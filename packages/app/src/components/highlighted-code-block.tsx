import React, { useCallback, useMemo, useState } from "react";
import { View, Text, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useTranslation } from "react-i18next";
import type { HighlightToken } from "@getpaseo/highlight/themes";
import {
  BlockCopyButton,
  blockCopyGlyphInset,
  blockCopyRoom,
} from "@/components/markdown/block-copy-button";
import { useIsCompactFormFactor } from "@/constants/layout";
import { isWeb } from "@/constants/platform";
import { useRevealsWithoutHover } from "@/hooks/hover-reveal";
import { SPACING } from "@/styles/theme";
import { syntaxTokenStyleFor } from "@/styles/syntax-token-styles";
import { CODE_SURFACE_DATASET } from "@/styles/code-surface";
import { type KeyedLine, useKeyedHighlightedLines } from "@/utils/highlight-cache";
import {
  markdownCopyCodeBlockDataSet,
  markdownCopyDataSet,
  TRAILING_CODE_LINE_BREAKS,
} from "@/assistant-selection-copy/markup";

interface HighlightedCodeBlockProps {
  streaming?: boolean;
  code: string;
  language: string | null | undefined;
  inheritedStyles: TextStyle;
  textStyle: TextStyle;
}

// Fence info strings ("```ts", "```typescript", "```ts {1,3}") map to the
// extension-based parser table in @getpaseo/highlight. Aliases here only
// cover names that don't already match an extension key in parsers.ts.
const LANGUAGE_ALIASES: Record<string, string> = {
  typescript: "ts",
  javascript: "js",
  python: "py",
  rust: "rs",
  golang: "go",
  "c++": "cpp",
  csharp: "cs",
  "c#": "cs",
  objc: "m",
  "objective-c": "m",
  markdown: "md",
  elixir: "ex",
  terraform: "tf",
  shell: "sh",
  ruby: "rb",
  kotlin: "kt",
  powershell: "ps1",
  pwsh: "ps1",
  protobuf: "proto",
  perl: "pl",
  latex: "tex",
  stex: "tex",
};

export function fenceLanguageToExtension(info: string | null | undefined): string | null {
  if (!info) return null;
  const first = info.trim().split(/\s+/)[0]?.toLowerCase();
  if (!first) return null;
  const normalized = first.replace(/^\./, "");
  return LANGUAGE_ALIASES[normalized] ?? normalized;
}

function stripTerminalFenceNewline(code: string): string {
  return code.endsWith("\n") ? code.slice(0, -1) : code;
}

export const HighlightedCodeBlock = React.memo(function HighlightedCodeBlock({
  code,
  language,
  streaming,
  inheritedStyles,
  textStyle,
}: HighlightedCodeBlockProps) {
  const compact = useIsCompactFormFactor();
  // Box styles (bg / padding / border / radius / margin) go on the wrapper View
  // so the absolute copy button positions relative to the visible code area,
  // not to a parent that includes the Text's own marginVertical.
  const { containerStyle, innerTextStyle } = useMemo(
    () => splitFenceStyle(inheritedStyles, textStyle, compact),
    [inheritedStyles, textStyle, compact],
  );
  const renderedCode = useMemo(() => stripTerminalFenceNewline(code), [code]);
  const copyDataSet = useMemo(
    () => ({ ...CODE_SURFACE_DATASET, ...markdownCopyCodeBlockDataSet(language) }),
    [language],
  );

  const extension = fenceLanguageToExtension(language);
  const keyedLines = useKeyedHighlightedLines(renderedCode, extension, { streaming });

  const { t } = useTranslation();
  const revealsWithoutHover = useRevealsWithoutHover();
  const [isHovered, setIsHovered] = useState(false);
  const handlePointerEnter = useCallback(() => setIsHovered(true), []);
  const handlePointerLeave = useCallback(() => setIsHovered(false), []);
  const controlsVisible = isHovered || revealsWithoutHover;
  // Copy the code without its trailing blank lines. A fence body ends in a newline,
  // and ends in more than one when the author left a blank line before the closing
  // fence; pasting any of them into a terminal runs the last line.
  const copyCode = useCallback(async () => {
    const content = code.replace(TRAILING_CODE_LINE_BREAKS, "");
    if (!content) return false;
    return Clipboard.setStringAsync(content);
  }, [code]);

  return (
    <View
      style={containerStyle}
      dataSet={copyDataSet}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {keyedLines ? (
        <Text style={innerTextStyle} dataSet={markdownCopyDataSet.code}>
          {renderCodeSegments(keyedLines)}
        </Text>
      ) : (
        <Text style={innerTextStyle} dataSet={markdownCopyDataSet.code}>
          {renderedCode}
        </Text>
      )}
      <BlockCopyButton
        onCopy={copyCode}
        visible={controlsVisible}
        label={t("message.actions.copyCode")}
      />
    </View>
  );
});

// Keep new tokens from forcing layout of every preceding line. Inline blocks
// preserve literal newlines in innerText and browser selections.
const WEB_GROUP_LINES = 64;
const WEB_GROUP_STYLE = { display: "inline-block", width: "100%", verticalAlign: "top" };

function renderCodeSegments(keyedLines: KeyedLine[]): React.ReactNode[] {
  if (!isWeb) return renderLines(keyedLines, 0, keyedLines.length);
  const groups = [];
  for (let start = 0; start < keyedLines.length; start += WEB_GROUP_LINES) {
    const end = Math.min(start + WEB_GROUP_LINES, keyedLines.length);
    // The previous group already ends in a newline. An empty inline block
    // for the trailing empty line would add another row of height.
    if (
      start > 0 &&
      end === start + 1 &&
      keyedLines[start].tokens.every(({ token }) => !token.text)
    ) {
      break;
    }
    groups.push(
      <span key={start} style={keyedLines.length > WEB_GROUP_LINES ? WEB_GROUP_STYLE : undefined}>
        {renderLines(keyedLines, start, end)}
        {end < keyedLines.length ? "\n" : null}
      </span>,
    );
  }
  return groups;
}

function renderLines(keyedLines: KeyedLine[], start: number, end: number): React.ReactNode[] {
  const segments: React.ReactNode[] = [];
  for (let lineIndex = start; lineIndex < end; lineIndex += 1) {
    const line = keyedLines[lineIndex];
    if (lineIndex > start) {
      segments.push(isWeb ? "\n" : <CodeTextSpan key={`${line.key}-newline`} text={"\n"} />);
    }
    segments.push(<HighlightedLine key={line.key} line={line} />);
  }
  return segments;
}

// Highlighting a growing block recreates token objects. Earlier lines can also
// change style when a multiline construct closes, even if the text is identical.
const HighlightedLine = React.memo(
  function HighlightedLine({ line }: { line: KeyedLine }) {
    if (isWeb) {
      return line.tokens.map(({ key, token }) =>
        token.style ? (
          <span key={key} style={syntaxTokenStyleFor(token.style)}>
            {token.text}
          </span>
        ) : (
          token.text
        ),
      );
    }
    return line.tokens.map(({ key, token }) => <TokenSpan key={key} token={token} />);
  },
  ({ line: previous }, { line: next }) => {
    if (previous === next) return true;
    if (previous.tokens.length !== next.tokens.length) return false;
    for (let i = 0; i < previous.tokens.length; i++) {
      const a = previous.tokens[i].token;
      const b = next.tokens[i].token;
      if (a.text !== b.text || a.style !== b.style) return false;
    }
    return true;
  },
);

interface TokenSpanProps {
  token: HighlightToken;
}

const TokenSpan = React.memo(function TokenSpan({ token }: TokenSpanProps) {
  return (
    <Text style={token.style ? syntaxTokenStyleFor(token.style) : undefined}>{token.text}</Text>
  );
});

interface CodeTextSpanProps {
  text: string;
}

const CodeTextSpan = React.memo(function CodeTextSpan({ text }: CodeTextSpanProps) {
  return <Text>{text}</Text>;
});

interface SplitStyles {
  containerStyle: StyleProp<ViewStyle>;
  innerTextStyle: StyleProp<TextStyle>;
}

const CONTAINER_BASE: ViewStyle = { position: "relative" };
const COPY_GLYPH_INSET = blockCopyGlyphInset({ spacing: SPACING });
const WEB_SELECTABLE: TextStyle = isWeb ? ({ userSelect: "text" } as TextStyle) : {};

function splitFenceStyle(
  inheritedStyles: TextStyle,
  textStyle: TextStyle,
  compact: boolean,
): SplitStyles {
  const { fontFamily, fontSize, color, ...box } = textStyle;
  const textOnly: TextStyle = { ...WEB_SELECTABLE };
  if (fontFamily !== undefined) textOnly.fontFamily = fontFamily;
  if (fontSize !== undefined) textOnly.fontSize = fontSize;
  if (fontSize !== undefined) textOnly.lineHeight = Math.round(fontSize * 1.45);
  if (color !== undefined) textOnly.color = color;
  return {
    containerStyle: [box as ViewStyle, CONTAINER_BASE, blockCopyRoom(compact, COPY_GLYPH_INSET)],
    innerTextStyle: [inheritedStyles, textOnly],
  };
}
