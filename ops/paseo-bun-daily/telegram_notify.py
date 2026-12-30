"""Host-only Telegram delivery for build events and merge conflicts."""

import html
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


APP = "Paseo Bun"
TARGETS = "Linux, Windows"
ICONS = {"Building": "🔨", "Build succeeded": "✅", "Build failed": "❌", "Merge conflict": "⚠️"}


def card(event, rows):
    # Match docker-events-telegram's bold title and fixed-width label column.
    stamp = time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime())
    fields = [*rows, ("Host", socket.gethostname()), ("Time", stamp)]
    body = "\n".join(f"{label:<10}{value}" for label, value in fields)
    return f"<b>{ICONS[event]} {event} · {APP}</b>\n<pre>{html.escape(body, quote=False)}</pre>"


def build_message(event, *, version=None, source=None, commit=None, step=None, error=None, url=None, installed=False):
    rows = [("Targets", TARGETS)]
    if version:
        rows.append(("Version", f"v{version}"))
    if source:
        rows.append(("Source", source))
    if commit:
        rows.append(("Commit", commit[:12]))
    if installed:
        rows.append(("Installed", "Linux desktop + CLI"))
    if step:
        rows.append(("Step", step))
    if error:
        rows.append(("Error", error))
    text = card(event, rows)
    if event == "Build succeeded" and url and url.startswith("https://github.com/"):
        text += f'\n<a href="{html.escape(url)}">View release</a>'
    return text


def message(fork, branch, head, upstream, paths):
    rows = [
        ("Repo", fork),
        ("Target", f"main @ {head[:12]}"),
        ("Source", f"{branch[:80]} @ {upstream[:12]}"),
        ("Files", len(paths)),
    ]
    for path in paths[:10]:
        name = "".join(c if c.isprintable() else "?" for c in path[:160])
        rows.append(("", name))
    if len(paths) > 10:
        rows.append(("", f"… and {len(paths) - 10} more"))
    return card("Merge conflict", rows)


def send(fork, branch, head, upstream, paths):
    return deliver(message(fork, branch, head, upstream, paths))


def build_event(event, **fields):
    # Only pass runner-generated metadata. Raw logs can contain credentials.
    try:
        text = build_message(event, **fields)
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
            "parse_mode": "HTML",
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
