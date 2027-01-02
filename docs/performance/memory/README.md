# Memory regression measurements

## Terminal uploads (PORT-122)

The Vitest fixture blocked the first upload and enqueued ten synthetic 8 MiB files. Each reader sampled process.memoryUsage().arrayBuffers immediately after allocating its payload. The baseline from 967fcc3df started ten reads. The revised queue started one. See terminal.jsonl for the maximum increase from the starting sample, in bytes. The fixture measures JavaScript buffers only. OS clipboard storage and upload transport copies are outside its scope.

Run the file-paste queue, drop routing and terminal emulator browser test files individually. Keep clipboard access inside the gesture and delay reading browser file bytes until their turn.
