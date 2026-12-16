"""Hear about changes in your workspace the moment they happen.

Opens one WebSocket connection with your API key, subscribes to the workspace
(optionally only some events and some objects) and prints each change as one
line of JSON. Replace `handle` with what your system should do.

    pip install -r requirements.txt
    SOFTSYNC_API_KEY=sk_live_... python listen.py

Optional: SOFTSYNC_API, SOFTSYNC_WORKSPACE, SOFTSYNC_EVENTS (comma list),
SOFTSYNC_OBJECTS (comma list), as in the Node example.

Keep the key on your server. Never ship it in a web page or a phone app.
"""

import json
import os
import sys
from datetime import datetime, timezone

import socketio

API = os.environ.get("SOFTSYNC_API", "https://api.softsync.ai").rstrip("/")
KEY = os.environ.get("SOFTSYNC_API_KEY")
if not KEY:
    sys.exit("Set SOFTSYNC_API_KEY (Settings -> API Keys).")


def comma_list(name):
    value = os.environ.get(name, "")
    items = [item.strip() for item in value.split(",") if item.strip()]
    return items or None


subscription = {
    key: value
    for key, value in {
        "workspaceId": os.environ.get("SOFTSYNC_WORKSPACE"),
        "events": comma_list("SOFTSYNC_EVENTS"),
        "objects": comma_list("SOFTSYNC_OBJECTS"),
    }.items()
    if value
}


def handle(change):
    """Your code goes here. Make it safe to run twice for the same change."""
    print(json.dumps(change), flush=True)


sio = socketio.Client(reconnection=True)


@sio.on("connect", namespace="/sync")
def on_connect():
    # Runs again after every reconnect: the server forgets subscriptions.
    sio.emit("workspace:subscribe", subscription, namespace="/sync")


@sio.on("workspace:subscribed", namespace="/sync")
def on_subscribed(ack):
    print(f"listening to {ack['workspaceId']}", file=sys.stderr, flush=True)


@sio.on("sync:event", namespace="/sync")
def on_sync(event):
    # One event can carry many changes (a batch edit sends up to 100).
    for change in event["deltaChanges"]:
        old, new = change.get("oldData") or {}, change.get("newData") or {}
        handle({
            "type": event["type"],
            "id": change["entityId"],
            "object": new.get("tableId") or old.get("tableId"),
            "before": old.get("data"),
            "after": new.get("data"),
            "by": event.get("userId"),
            "at": datetime.fromtimestamp(event["timestamp"] / 1000, timezone.utc).isoformat(),
        })


@sio.on("error", namespace="/sync")
def on_error(error):
    print("refused:", error.get("message"), file=sys.stderr, flush=True)


sio.connect(API, namespaces=["/sync"], transports=["websocket"], auth={"apiKey": KEY})
sio.wait()
