# PORT-124 startup diagnostics

Each row in results.jsonl comes from a fresh Node 24.21.0 process on macOS arm64. The baseline used readFile with UTF-8 decoding and split on LF, keeping the last 30 entries. The new path counted bytesRead on each positional read. Peak RSS includes the entire Node process and comes from process.resourceUsage().maxRSS in KiB.

The small log contains 15 copies of hello followed by LF. The large log contains 102,400 lines of 1,023 ASCII x characters followed by LF. The single-line file contains 100 MiB of ASCII x characters. The baseline reads the file size in each case. Both multiline outputs kept their original lengths. The single-line tail includes a truncation marker.

Run packages/server/src/server/daemon-log-tail.test.ts to check the read ceiling, trailing newlines and UTF-8 boundaries. The daemon-instance test covers the launch error code, reason and path.
