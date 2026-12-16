# Live events: hear about changes the moment they happen

Your own system stays connected to SoftSync and is told about each change as it happens: a deal moves stage, a contact is added, a message comes in. You don't need to ask the API over and over.

| Folder | What it is |
| --- | --- |
| [`node/`](node) | A Node listener (Node 20+). It catches up on what it missed while it was stopped. |
| [`python/`](python) | The same listener in Python. |

Both print each change as one line of JSON. Put your own code in `handle`.

## How it fits together

```
 your server ──(one WebSocket, your API key)──► SoftSync
      ▲                                            │
      └──── record:created, record:updated, … ◄────┘
```

1. Your server opens one connection to `https://api.softsync.ai/sync` with your workspace API key. Keep the key on your server, never in a web page or a phone app.
2. It subscribes to the workspace. It can ask for only some events and only some Objects.
3. Changes arrive as they happen. It only hears what the key's owner can see, and private Fields are left out, as in the app.

The connection uses [Socket.IO](https://socket.io/docs/v4/) version 4, so use a Socket.IO client (`socket.io-client`, `python-socketio`, or the client for your language) rather than a bare WebSocket.

## Run it

```bash
cd node
npm install
SOFTSYNC_API_KEY=sk_live_… npm start
```

```bash
cd python
pip install -r requirements.txt
SOFTSYNC_API_KEY=sk_live_… python listen.py
```

Change something in the app and watch it print:

```json
{"type":"record:updated","id":"…","object":"…","before":{"<country field id>":"Norway"},"after":{"<country field id>":"Denmark"},"by":"…","at":"2026-12-16T10:04:11.000Z"}
```

`before` and `after` hold only the Fields that changed, keyed by field id. `GET /table/describe` lists every Object with its field ids.

## Choose what you hear

| Setting | Example | Default |
| --- | --- | --- |
| `SOFTSYNC_EVENTS` | `record:created,record:updated` or `record:*` | every event |
| `SOFTSYNC_OBJECTS` | `Deals,Companies` (names or ids) | every Object |
| `SOFTSYNC_WORKSPACE` | a workspace id | the key's own workspace |
| `SOFTSYNC_API` | your API address | `https://api.softsync.ai` |

| Event | When |
| --- | --- |
| `record:created` · `record:updated` · `record:deleted` | A record changed |
| `table:created` · `table:updated` · `table:deleted` | An Object or its fields changed |
| `view:created` · `view:updated` · `view:deleted` | A saved view changed |
| `message:created` · `message:updated` · `message:deleted` | An email, chat or other message came in or changed |
| `conversation:updated` | A shared-inbox conversation changed |
| `workflow:run-updated` | An automation run moved on |

A wrong key, a workspace you're not in, or an unknown event or Object is refused with a plain message. An unknown event's message lists the events you can choose.

## Never miss a change

The connection tells you about changes while it is open. It does not replay what happened while you were away. So the Node example:

- remembers the time of the last change it handled, in `.last-seen`;
- on every start and reconnect, asks the Records API for what changed since then (`__system_updated_at`) and prints those as `record:caught-up`;
- is safe to run twice on the same change. Make your `handle` safe too.

Edits of 100 records or more arrive live, up to 100 per event. Imports and syncs from accounting systems are not sent one record at a time, so also run the catch-up every few minutes if those matter to you.

## Rather have SoftSync call your server?

Build an automation that starts when a record changes and sends an HTTP request to your address. See **Workflows & webhooks** in the API guide.

These examples are tested against the real app on every change, so what you copy works.
