import { cacheRender, readCachedRender } from "./render-cache";
import { useCallback, useEffect, useMemo, useReducer } from "react";
import {
  createMermaidRenderModel,
  getMermaidRenderRequest,
  reduceMermaidRenderModel,
  type DiagramColorScheme,
  type DiagramDimensions,
  type RenderedDiagram,
} from "./render-model";
import { containsUnsafeMermaidSource } from "./source-policy";
import type { CodeFencePhase } from "../registry";

export function useMermaidRenderModel({
  source,
  phase,
  colorScheme,
}: {
  source: string;
  phase: CodeFencePhase;
  colorScheme: DiagramColorScheme;
}) {
  const renderInput = useMemo(
    () => ({
      source,
      phase,
      colorScheme,
      rejected: containsUnsafeMermaidSource(source),
      cached: readCachedRender(source, colorScheme),
    }),
    [colorScheme, phase, source],
  );
  const [state, dispatch] = useReducer(
    reduceMermaidRenderModel,
    renderInput,
    createMermaidRenderModel,
  );

  useEffect(() => {
    dispatch({ type: "inputChanged", input: renderInput });
  }, [renderInput]);

  const rendered = useCallback(
    (response: {
      revision: number;
      source: string;
      colorScheme: DiagramColorScheme;
      dimensions: DiagramDimensions;
    }) => {
      const cached: RenderedDiagram = {
        source: response.source,
        colorScheme: response.colorScheme,
        ...response.dimensions,
      };
      cacheRender(cached);
      dispatch({
        type: "rendered",
        revision: response.revision,
        source: response.source,
        colorScheme: response.colorScheme,
        dimensions: response.dimensions,
      });
    },
    [],
  );
  const renderFailed = useCallback((revision: number) => {
    dispatch({ type: "renderFailed", revision });
  }, []);

  return {
    state,
    request: getMermaidRenderRequest(state),
    rendered,
    renderFailed,
  };
}
