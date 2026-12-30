"""Host-only Telegram delivery for build events and merge conflicts."""

import http.client
import json
import re
import socket
import subprocess
import time
from pathlib import Path

CREDENTIAL = Path.home() / ".config/paseo-bun-daily/telegram.cred"


def settings():
    result = subprocess.run(
        [
            "systemd-creds",
            "decrypt",
            "--user",
            "--name=paseo-bun-telegram",
            CREDENTIAL,
            "-",
        ],
        check=True,
        capture_output=True,
        timeout=10,
    )
    config = json.loads(result.stdout)
    if (
        not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", config["token"])
        or not config["chat_id"]
    ):
        raise ValueError("Invalid Telegram configuration")
    return config


def message(fork, branch, head, upstream, paths):
    files = [
        "".join(c if c.isprintable() else "?" for c in path[:160])
        for path in paths[:10]
    ]
    if len(paths) > len(files):
        files.append(f"… and {len(paths) - len(files)} more")
    return "\n".join(
        [
            f"Paseo Bun sync stopped on {socket.gethostname()}",
            f"{fork} main ({head[:12]}) ← {branch[:80]} ({upstream[:12]})",
            "No build, push or release. Resolve the conflicts on the fork.",
            f"Conflicting files ({len(paths)})",
            *files,
        ]
    )


def send(fork, branch, head, upstream, paths):
    return deliver(message(fork, branch, head, upstream, paths))


def build_event(event, detail):
    # Only pass runner-generated metadata. Raw logs can contain credentials.
    try:
        title = "Paseo Bun · Linux + Windows"
        text = f"{title} · {event}\n{socket.gethostname()}\n{detail}"
        for delay in (0, 2, 8):
            if delay:
                time.sleep(delay)
            result = deliver(text)
            if result != "delivery failed":
                break
    except Exception:
        result = "delivery failed"
    print(f"Telegram {event}: {result}", flush=True)
    return result


def deliver(text):
    # Never pass a bot URL, response body or exception from the API to the journal.
    try:
        config = settings()
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError):
        return "credential missing or invalid"

    try:
        payload = {
            "chat_id": config["chat_id"],
            "text": text,
            "link_preview_options": {"is_disabled": True},
        }
        if config.get("message_thread_id"):
            payload["message_thread_id"] = config["message_thread_id"]
        connection = http.client.HTTPSConnection("api.telegram.org", timeout=15)
        try:
            connection.request(
                "POST",
                f"/bot{config['token']}/sendMessage",
                json.dumps(payload),
                {"Content-Type": "application/json"},
            )
            response = connection.getresponse()
            if (
                response.status == 200
                and json.loads(response.read(65536)).get("ok") is True
            ):
                return "sent"
        finally:
            connection.close()
    except (OSError, http.client.HTTPException, ValueError, TypeError, AttributeError):
        pass
    return "delivery failed"
