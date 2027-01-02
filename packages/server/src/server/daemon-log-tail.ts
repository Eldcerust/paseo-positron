import { open, type FileHandle } from "node:fs/promises";

const MAX_BYTES = 64 * 1024;
const CHUNK_BYTES = 4096;

export async function readDaemonLogTail(path: string): Promise<string> {
  const file = await open(path, "r");
  try {
    return await readTail(file);
  } finally {
    await file.close();
  }
}

export async function readTail(file: FileHandle): Promise<string> {
  const { size } = await file.stat();
  const buffer = Buffer.allocUnsafe(Math.min(size, MAX_BYTES));
  let start = buffer.length;
  let remaining = 30;
  while (start > 0) {
    const length = Math.min(start, CHUNK_BYTES);
    start -= length;
    const position = size - buffer.length + start;
    const { bytesRead } = await file.read(buffer, start, length, position);
    // A concurrent rotation or truncation must never expose uninitialized bytes.
    if (bytesRead !== length) return "";
    for (let i = start + length - 1; i >= start; i--) {
      // Preserve the previous split("\n").slice(-30) behavior, including trailing LF.
      if (buffer[i] === 10 && --remaining === 0) return buffer.toString("utf8", i + 1);
    }
  }
  if (size <= MAX_BYTES) return buffer.toString("utf8");
  // Decode once, skipping a partial leading UTF-8 sequence at the byte ceiling.
  while (start < buffer.length && (buffer[start]! & 0xc0) === 0x80) start++;
  return "[earlier log output truncated]\n" + buffer.toString("utf8", start);
}
