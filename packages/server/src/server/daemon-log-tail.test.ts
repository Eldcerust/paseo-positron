import { mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readDaemonLogTail, readTail } from "./daemon-log-tail.js";

let dir: string;
let path: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "daemon-tail-"));
  path = join(dir, "daemon.log");
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("missing logs can be ignored by the startup error handler", async () => {
  await expect(readDaemonLogTail(path)).rejects.toMatchObject({ code: "ENOENT" });
});
test("matches the previous line selection including CRLF and UTF-8 across chunks", async () => {
  for (const text of [
    "",
    "one",
    "two\n",
    "😀" + "x".repeat(4094),
    "line\r\n".repeat(2000) + "last\n",
    "🌍\n".repeat(40) + "last",
  ]) {
    await writeFile(path, text);
    expect(await readDaemonLogTail(path)).toBe(text.split("\n").slice(-30).join("\n"));
  }
});
test("bounds a single 100 MiB line and skips a split UTF-8 codepoint", async () => {
  const f = await open(path, "w+");
  try {
    const size = 100 * 1024 * 1024;
    await f.truncate(size);
    await f.write(Buffer.from("😀" + "x".repeat(65534)), 0, 65538, size - 65538);
    const read = vi.spyOn(f, "read");
    expect(await readTail(f)).toBe("[earlier log output truncated]\n" + "x".repeat(65534));
    expect(read.mock.calls).toHaveLength(16);
    for (let i = 1; i <= 16; i++) {
      expect(read).toHaveBeenNthCalledWith(
        i,
        expect.any(Buffer),
        65536 - i * 4096,
        4096,
        size - i * 4096,
      );
    }
    read.mockClear();
    await f.write(Buffer.from("a\n".repeat(40)), 0, 80, size - 80);
    expect(await readTail(f)).toBe("a\n".repeat(29));
    expect(read.mock.calls).toHaveLength(1);
  } finally {
    await f.close();
  }
});
