import type { DiagramColorScheme, RenderedDiagram } from "./render-model";

const renderCache = new Map<string, RenderedDiagram>();
const RENDER_CACHE_LIMIT = 50;
// Source can be retained both in the lookup key and in the diagram metadata.
// Limit the sum of source lengths independently of the number of entries.
const SOURCE_BUDGET = 256 * 1024;
let retained = 0;

function cacheKey(source: string, colorScheme: DiagramColorScheme): string {
  return `${colorScheme}\u0000${source}`;
}

export function readCachedRender(
  source: string,
  colorScheme: DiagramColorScheme,
): RenderedDiagram | null {
  if (source.length > SOURCE_BUDGET) return null;
  return renderCache.get(cacheKey(source, colorScheme)) ?? null;
}

export function cacheRender(rendered: RenderedDiagram): void {
  const length = rendered.source.length;
  if (length > SOURCE_BUDGET) return;
  const key = cacheKey(rendered.source, rendered.colorScheme);
  if (renderCache.has(key)) {
    // An exact key match has the same source length. Refresh dimensions in place.
    renderCache.set(key, rendered);
    return;
  }
  while (renderCache.size >= RENDER_CACHE_LIMIT || retained + length > SOURCE_BUDGET) {
    const oldest = renderCache.entries().next();
    if (oldest.done) break;
    const [oldKey, diagram] = oldest.value;
    retained -= diagram.source.length;
    renderCache.delete(oldKey);
  }
  renderCache.set(key, rendered);
  retained += length;
}
