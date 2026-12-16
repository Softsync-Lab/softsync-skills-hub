// Hear about changes in your workspace the moment they happen.
//
// It opens one WebSocket connection with your API key, subscribes to the
// workspace (optionally only some events and some objects), catches up on
// anything it missed while it was away, then prints each change as one line
// of JSON. Replace `handle` with what your system should do.
//
//   SOFTSYNC_API_KEY=sk_live_…  node listen.mjs
//
// Optional:
//   SOFTSYNC_API        the API address (default https://api.softsync.ai)
//   SOFTSYNC_WORKSPACE  the workspace id (default: the key's own workspace)
//   SOFTSYNC_EVENTS     e.g. record:created,record:updated   (default: everything)
//   SOFTSYNC_OBJECTS    e.g. Deals,Companies                 (default: every object)
//
// Keep the key on your server. Never ship it in a web page or a phone app.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { io } from 'socket.io-client';

loadEnv(new URL('./.env', import.meta.url));

const API = (process.env.SOFTSYNC_API || 'https://api.softsync.ai').replace(/\/$/, '');
const KEY = process.env.SOFTSYNC_API_KEY;
const list = (value) => (value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined);
const subscription = {
  workspaceId: process.env.SOFTSYNC_WORKSPACE || undefined,
  events: list(process.env.SOFTSYNC_EVENTS),
  objects: list(process.env.SOFTSYNC_OBJECTS),
};
// Where we remember the newest change we handled, to catch up after a restart.
const SEEN_FILE = new URL('./.last-seen', import.meta.url);

if (!KEY) {
  console.error('Set SOFTSYNC_API_KEY (Settings → API Keys).');
  process.exit(1);
}

/** Your code goes here. Make it safe to run twice for the same change. */
function handle(change) {
  console.log(JSON.stringify(change));
}

let lastSeen = existsSync(SEEN_FILE) ? Number(readFileSync(SEEN_FILE, 'utf8')) || 0 : 0;
function seen(timestamp) {
  if (timestamp <= lastSeen) return;
  lastSeen = timestamp;
  writeFileSync(SEEN_FILE, String(lastSeen));
}

const socket = io(`${API}/sync`, {
  transports: ['websocket'],
  auth: { apiKey: KEY },
});

// Runs on the first connect and after every reconnect: the server forgets
// subscriptions when the connection drops.
socket.on('connect', () => socket.emit('workspace:subscribe', subscription));

socket.on('workspace:subscribed', async (ack) => {
  console.error(`listening to ${ack.workspaceId}`, ack.events ?? 'every event', ack.objects ?? 'every object');
  if (!lastSeen) return; // first run: nothing to catch up on
  const tableIds = ack.objects ?? (await allObjects(ack.workspaceId));
  for (const tableId of tableIds) await catchUp(ack.workspaceId, tableId);
});

socket.on('sync:event', (event) => {
  // One event can carry many changes (a batch edit sends up to 100).
  for (const change of event.deltaChanges) {
    handle({
      type: event.type,
      id: change.entityId,
      object: change.newData?.tableId ?? change.oldData?.tableId,
      // For updates: only the fields that changed, keyed by field id.
      before: change.oldData?.data,
      after: change.newData?.data,
      by: event.userId,
      at: new Date(event.timestamp).toISOString(),
    });
  }
  seen(event.timestamp);
});

// Other events carry ids only; read the details through the API.
for (const name of ['conversation:updated', 'workflow:run-updated']) {
  socket.on(name, (payload) => handle({ type: name, ...payload }));
}

socket.on('error', (error) => console.error('refused:', error.message));
socket.on('disconnect', (reason) => console.error('disconnected:', reason, '(reconnecting)'));

/** Every Object in the workspace, when you subscribed to all of them. */
async function allObjects(workspaceId) {
  const res = await fetch(`${API}/table/describe`, {
    headers: { 'x-api-key': KEY, 'x-workspace-id': workspaceId },
  });
  if (!res.ok) throw new Error(`describe failed: ${res.status} ${await res.text()}`);
  const body = await res.json();
  return (body.tables ?? body.description?.tables ?? []).map((table) => table.id);
}

/** Everything in one object changed since we last saw a change. */
async function catchUp(workspaceId, tableId) {
  const since = new Date(lastSeen - 60_000).toISOString(); // a minute of overlap
  let cursor;
  do {
    const res = await fetch(`${API}/records/search`, {
      method: 'POST',
      headers: { 'x-api-key': KEY, 'x-workspace-id': workspaceId, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableId,
        fieldFilters: [{ fieldId: '__system_updated_at', operator: 'gte', value: since }],
        sort: { fieldId: '__system_updated_at', direction: 'asc' },
        limit: 100,
        ...(cursor ? { cursor } : {}),
      }),
    });
    if (!res.ok) throw new Error(`catch-up failed: ${res.status} ${await res.text()}`);
    const page = await res.json();
    for (const record of page.items ?? []) {
      handle({ type: 'record:caught-up', id: record.id, object: tableId, after: record.data });
    }
    cursor = page.hasNextPage ? page.nextCursor : undefined;
  } while (cursor);
}

function loadEnv(url) {
  if (!existsSync(url)) return;
  for (const line of readFileSync(url, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
}
