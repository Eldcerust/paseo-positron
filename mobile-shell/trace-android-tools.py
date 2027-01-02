"""Run on a light-theme test chat with keyboard up. Arguments: serial ToolsX ToolsY."""
import datetime
import json
import re
import struct
import subprocess
import sys
import time

_, serial, x, y = sys.argv
start = time.monotonic()
gfx = ("shell", "dumpsys", "gfxinfo", "sh.paseo.rust")


def adb(*args):
    return subprocess.check_output(["adb", "-s", serial, *args], timeout=12)


def log(event, **data):
    print(json.dumps(dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                          elapsed_ms=round((time.monotonic()-start)*1000),
                          event=event, **data)), flush=True)


def keyboard():
    match = re.search(rb"mInputShown=(true|false)", adb("shell", "dumpsys", "input_method"))
    visible = match and match[1] == b"true"
    log("keyboard", visible=visible)
    return visible


def sheet():
    # Sample the dim backdrop to bright sheet boundary. Never persist screen contents.
    raw = adb("exec-out", "screencap")
    w, h, fmt = struct.unpack_from("<III", raw)
    header = len(raw)-4*w*h
    if header not in (12, 16) or fmt not in (1, 2):
        raise ValueError((w, h, fmt, header))
    def brightness(row):
        return sorted(raw[header+4*(row*w+w*i//20)] for i in range(4,17))[6]
    top = next((i for i in range(h//10, h*9//10, 4)
                if brightness(i)>225 and 70<brightness(i-16)<190
                and brightness(i+40)>225), None)
    log("sheet_estimate", top_px=top, height_px=h)


if not keyboard():
    sys.exit("Focus the test composer first")
adb(*gfx, "reset")
log("tools_tap")
adb("shell", "input", "tap", str(int(x)), str(int(y)))
tap = time.monotonic()
for delay in (0, .25, .6, 1.2, 2.5):
    time.sleep(max(0, tap+delay-time.monotonic()))
    keyboard()
    sheet()
columns = []
frames = {}
for line in adb(*gfx, "framestats").decode().splitlines():
    parts = line.split(",")
    if parts[0] == "Flags":
        columns = parts
    elif columns and parts[0] == "0":
        row = dict(zip(columns, parts))
        t, end = int(row["IntendedVsync"]), int(row["FrameCompleted"])
        if t < end < 2**63-1:
            frames[t] = round((end-t)/1e6, 2)
log("gfxinfo", vsync_ns_to_duration_ms=frames, frames=len(frames),
    over_50_ms=sum(ms>50 for ms in frames.values()))
