import { positronWasm } from "./generated/positron-wasm.js";

interface Kernels {
  memory: WebAssembly.Memory;
  scratch(): number;
  fuzzy(queryLength: number, total: number, band: number): number;
  compact(queryLength: number, total: number): number;
  lines(length: number): number;
  shaping(length: number): number;
  width(length: number): number;
  sidechain(length: number): number;
}

// Disable individual paths before loading the application, e.g. for A/B tests.
const disabled = new Set(
  (globalThis as typeof globalThis & { __positronDisabled?: string[] }).__positronDisabled,
);
function enabled(name: string) {
  return typeof WebAssembly !== "undefined" && !disabled.has(name);
}

function moduleBytes() {
  return typeof Buffer !== "undefined"
    ? Buffer.from(positronWasm, "base64")
    : Uint8Array.from(globalThis.atob(positronWasm), (c) => c.charCodeAt(0));
}

const capacity = 65536;
let active: Kernels | null | undefined;
let widths: Float64Array;
let units: Uint16Array;
let bytes: Uint8Array;
let address = 0;

// Chromium WebView limits synchronous compilation on the UI thread to
// 4 KiB. Keep the callers synchronous and serve them from TS while loading.
async function prepareBrowser() {
  active = null;
  try {
    const { instance } = await WebAssembly.instantiate(moduleBytes());
    active = instance.exports as unknown as Kernels;
  } catch {
    // A restrictive CSP or an unsupported Wasm engine leaves TS in use.
  }
}

export const browserRustReady =
  typeof document !== "undefined" &&
  ["transcript", "history", "paths", "markdown", "diff"].some(enabled)
    ? prepareBrowser()
    : undefined;

function buffer(): Kernels {
  // Server and worker runtimes initialize lazily on the first eligible call.
  const wasm = (active ??= new WebAssembly.Instance(new WebAssembly.Module(moduleBytes()))
    .exports as unknown as Kernels);
  if (!address) address = wasm.scratch();
  if (bytes?.buffer !== wasm.memory.buffer) {
    widths = new Float64Array(wasm.memory.buffer, address + capacity * 2 - 128 * 8, 128);
    units = new Uint16Array(wasm.memory.buffer, address, capacity);
    bytes = new Uint8Array(wasm.memory.buffer, address, capacity * 2);
  }
  return wasm;
}

// A thrown trap can leave a Rust borrow outstanding. Retire the instance and
// use the original algorithms for the rest of this realm.
function retire(): undefined {
  active = null;
  return undefined;
}

export const sidechainRange = enabled("transcript")
  ? (input: Uint8Array, start: number, end: number): number | undefined => {
      const length = end - start;
      if (active === null || length >= capacity) return undefined;
      try {
        const wasm = buffer();
        bytes.set(input.subarray(start, end));
        const range = wasm.sidechain(length);
        if (range === -1 || (range >>> 16) + (range & 65535) > length) return undefined;
        return range;
      } catch {
        return retire();
      } finally {
        if (bytes?.byteLength) bytes.fill(0, 0, length);
      }
    }
  : undefined;

// Preserve JS UTF-16 offsets, including unpaired surrogates. A successful
// non-match is -1. Undefined requests a retry with the TypeScript algorithm.
function pair(query: string, text: string, band: number): number | undefined {
  const n = query.length;
  const total = n + text.length;
  if (active === null || !n || n > 128 || total >= (band ? capacity : 16384)) return undefined;
  if (text.length + band < n) return -1;
  try {
    const wasm = buffer();
    for (let i = 0; i < n; i++) units[i] = query.charCodeAt(i);
    for (let i = 0; i < text.length; i++) units[n + i] = text.charCodeAt(i);
    return band ? wasm.fuzzy(n, total, band) : wasm.compact(n, total);
  } catch {
    return retire();
  }
}

export const rustFuzzy = enabled("history")
  ? (query: string, text: string, band: number): number | undefined =>
      (band === 1 || band === 2) && query.length > band ? pair(query, text, band) : undefined
  : undefined;
export const rustCompact = enabled("paths")
  ? (query: string, path: string) => pair(query, path, 0)
  : undefined;

function copyText(text: string) {
  const wasm = buffer();
  for (let i = 0; i < text.length; i++) units[i] = text.charCodeAt(i);
  return wasm;
}

export const rustLines = enabled("markdown")
  ? (text: string) => {
      if (active === null || text.length >= capacity) return undefined;
      try {
        const count = copyText(text).lines(text.length);
        return units.slice(0, count);
      } catch {
        return retire();
      }
    }
  : undefined;

// Native UTF-8 encoding copies large ASCII lines directly. Non-ASCII
// always needs shaping and must use the original font-aware width path.
let encoder: TextEncoder | undefined;
function ascii(text: string) {
  const wasm = buffer();
  encoder ??= new TextEncoder();
  const { read, written } = encoder.encodeInto(text, bytes);
  return read === text.length && written === text.length ? wasm : undefined;
}

export const rustShaping = enabled("diff")
  ? (text: string) => {
      if (active === null || text.length >= capacity) return undefined;
      try {
        const wasm = ascii(text);
        return !wasm || Boolean(wasm.shaping(text.length));
      } catch {
        return retire();
      }
    }
  : undefined;

export const rustWidth = enabled("diff")
  ? (text: string, cache: Float64Array) => {
      if (active === null || text.length >= capacity || cache.length !== 128) return undefined;
      try {
        const wasm = ascii(text);
        if (!wasm) return undefined;
        widths.set(cache);
        const result = wasm.width(text.length);
        return Number.isNaN(result) ? undefined : result;
      } catch {
        return retire();
      }
    }
  : undefined;
