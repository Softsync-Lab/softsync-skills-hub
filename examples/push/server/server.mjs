// Your app's small server for push notifications. It is the only place that
// holds the workspace API key: the phone app talks to this server, and this
// server talks to SoftSync.
//
//   phone app ──► this server ──► SoftSync ──► Apple / Firebase / the browser ──► phone
//
// Routes the app calls:
//   PUT    /devices   { token, platform, provider?, keys? }  after the person allows pushes
//   DELETE /devices   { token }                              when the person signs out
//   POST   /events    { delivery_id, event }                 "delivered" or "opened"
//   POST   /test      { title?, text? }                      sends one push to yourself
//
// Who the person is: a real app knows that from its own sign-in. This example
// takes it from the `x-user` header so it runs without one. Replace `userOf`
// with your own check before you ship.
//
// No packages needed: Node 20 or newer.

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';

loadEnv(new URL('./.env', import.meta.url));

const API = (process.env.SOFTSYNC_API || 'https://api.softsync.ai').replace(/\/$/, '');
const KEY = process.env.SOFTSYNC_API_KEY;
let APP = process.env.SOFTSYNC_PUSH_APP || undefined; // the connected app, when there are several
let EVENTS = process.env.SOFTSYNC_PUSH_EVENTS || undefined; // where "delivered" and "opened" go
const PORT = Number(process.env.PORT || 8790);

if (!KEY) {
  console.error('Set SOFTSYNC_API_KEY in server/.env (a workspace API key). See the README.');
  process.exit(1);
}

/**
 * Finds the connected app and its "delivered and opened" address with the
 * key, so neither has to be copied by hand. Set SOFTSYNC_PUSH_APP and
 * SOFTSYNC_PUSH_EVENTS to skip this.
 */
async function findApp() {
  if (EVENTS) return;
  const listed = await softsync('GET', '/integrations');
  const apps = Array.isArray(listed.data) ? listed.data.filter((i) => i.type === 'push') : [];
  const app = APP ? apps.find((i) => i.id === APP) : apps[0];
  if (!app) {
    console.log('No connected push app found for this key: "delivered" and "opened" are not reported.');
    return;
  }
  if (apps.length > 1 && !APP) console.log(`More than one push app: using ${app.id}. Set SOFTSYNC_PUSH_APP to choose.`);
  APP = app.id;
  const hooks = await softsync('GET', `/connector-auth/connections/${app.id}/webhooks`);
  EVENTS = hooks.data?.webhooks?.find((hook) => hook.webhookKey === 'app_events')?.url;
}

/** The id your app knows the signed-in person by. Replace with your own sign-in. */
function userOf(req) {
  const user = String(req.headers['x-user'] || '').trim();
  return user || null;
}

async function softsync(method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { 'x-api-key': KEY, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  return { status: response.status, data };
}

const routes = {
  /** The app got a push token: keep it for this person. */
  'PUT /devices': async (req, body) => {
    const user = userOf(req);
    if (!user) return [401, { error: 'Sign in first' }];
    const { token, platform, provider, keys, app_version, os, model, locale } = body;
    if (!token || !platform) return [400, { error: 'token and platform are needed' }];
    return softsync('PUT', '/connector-api/push/devices', {
      ...(APP ? { app: APP } : {}),
      user,
      token,
      platform,
      ...(provider ? { provider } : {}),
      ...(keys ? { keys } : {}),
      ...(app_version ? { app_version } : {}),
      ...(os ? { os } : {}),
      ...(model ? { model } : {}),
      ...(locale ? { locale } : {}),
    }).then(({ status, data }) => [status, data]);
  },

  /** The person signed out: stop sending to this phone. */
  'DELETE /devices': async (req, body) => {
    if (!body.token) return [400, { error: 'token is needed' }];
    return softsync('DELETE', '/connector-api/push/devices', {
      ...(APP ? { app: APP } : {}),
      token: body.token,
    }).then(({ status, data }) => [status, data]);
  },

  /** The push arrived ("delivered") or was tapped ("opened"). */
  'POST /events': async (_req, body) => {
    if (!EVENTS) return [202, { skipped: 'No connected push app found, so nothing was reported' }];
    const { delivery_id, event } = body;
    if (!delivery_id || !['delivered', 'opened'].includes(event)) {
      return [400, { error: 'delivery_id and event (delivered or opened) are needed' }];
    }
    const response = await fetch(EVENTS, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ delivery_id, event }),
    });
    return [response.status, { ok: response.ok }];
  },

  /** For trying it out: one push to the signed-in person. Remove before you ship. */
  'POST /test': async (req, body) => {
    const user = userOf(req);
    if (!user) return [401, { error: 'Sign in first' }];
    return softsync('POST', '/message-channels/send', {
      channel: 'push',
      ...(APP ? { integrationId: APP } : {}),
      to: user,
      title: body.title || 'Hello from your app',
      text: body.text || `Sent at ${new Date().toLocaleTimeString('en-GB')}`,
      transactional: true,
    }).then(({ status, data }) => [status, data]);
  },
};

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://local').pathname;
  const route = routes[`${req.method} ${path}`];
  if (req.method === 'OPTIONS') return send(res, 204, null);
  if (req.method === 'GET' && path === '/') return send(res, 200, { ok: true });
  if (!route) return send(res, 404, { error: 'Not found' });
  try {
    const [status, data] = await route(req, await readJson(req));
    console.log(`${req.method} ${path} → ${status}`);
    send(res, status, data);
  } catch (error) {
    console.error(`${req.method} ${path} failed:`, error.message);
    send(res, 502, { error: 'Could not reach SoftSync' });
  }
}).listen(PORT, async () => {
  console.log(`Push example server on http://localhost:${PORT}`);
  await findApp().catch((error) => console.log(`Could not look up the connected app: ${error.message}`));
  console.log(EVENTS ? 'Reporting "delivered" and "opened".' : '"Delivered" and "opened" are not reported.');
});

function send(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json',
    // The example apps run on a phone or a simulator; a web build needs this.
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type, x-user',
    'access-control-allow-methods': 'GET, PUT, POST, DELETE, OPTIONS',
  });
  res.end(data === null ? '' : JSON.stringify(data));
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
}
