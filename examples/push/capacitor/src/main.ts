import { Capacitor } from '@capacitor/core';
import { PushNotifications, type PushNotificationSchema } from '@capacitor/push-notifications';

// Your small server (examples/push/server). The app never holds the workspace key.
const SERVER =
  import.meta.env.VITE_PUSH_SERVER_URL ||
  (Capacitor.getPlatform() === 'android' ? 'http://10.0.2.2:8790' : 'http://localhost:8790');

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const userBox = $<HTMLInputElement>('user');
const status = $('status');
const testButton = $<HTMLButtonElement>('test');
const signOutButton = $<HTMLButtonElement>('signOut');

userBox.value = localStorage.getItem('user') ?? 'demo-user';
let token: string | null = null;
const user = () => userBox.value.trim() || 'demo-user';

async function server(method: string, path: string, body: object, asUser = true) {
  const response = await fetch(`${SERVER}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      // Stands in for your own sign-in; see userOf() in the server.
      ...(asUser ? { 'x-user': user() } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}: ${await response.text()}`);
}

/** "delivered" when the push arrives, "opened" when the person taps it. */
const report = (event: 'delivered' | 'opened', push: PushNotificationSchema) => {
  const id = push.data?.delivery_id ?? push.data?.aps?.delivery_id;
  if (id) server('POST', '/events', { delivery_id: id, event }, false).catch(() => {});
};

// Android hands a tapped push to the app without its title and text.
const words = (push: PushNotificationSchema) => [push.title, push.body].filter(Boolean).join(': ');

const showLast = (text: string) => {
  $('lastBox').hidden = false;
  $('last').textContent = text;
};

// 2. The phone's token: from Apple on an iPhone, from Firebase on Android.
PushNotifications.addListener('registration', async ({ value }) => {
  token = value;
  try {
    await server('PUT', '/devices', {
      token: value,
      platform: Capacitor.getPlatform(),
      // iPhone: Capacitor hands you Apple's own token, sent straight to Apple.
      provider: Capacitor.getPlatform() === 'ios' ? 'apple' : 'firebase',
    });
    localStorage.setItem('user', user());
    status.textContent = `This phone gets pushes for ${user()}`;
    testButton.disabled = signOutButton.disabled = false;
  } catch (error) {
    status.textContent = (error as Error).message;
  }
});

PushNotifications.addListener('registrationError', ({ error }) => {
  status.textContent = `No token: ${error}`;
});

// A push while the app is open.
PushNotifications.addListener('pushNotificationReceived', (push) => {
  showLast(words(push));
  report('delivered', push);
});

// 3. The person tapped a push (the app may have been closed).
PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
  showLast(words(notification) ? `Opened · ${words(notification)}` : 'Opened a push');
  report('delivered', notification);
  report('opened', notification);
  const link = notification.data?.link;
  if (link) window.open(link, '_system');
});

// 1. Ask the person, then ask for this phone's token.
$('allow').addEventListener('click', async () => {
  let permission = await PushNotifications.checkPermissions();
  if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== 'granted') {
    status.textContent = 'Notifications are off. Turn them on in Settings.';
    return;
  }
  if (Capacitor.getPlatform() === 'android') {
    await PushNotifications.createChannel({ id: 'updates', name: 'Updates', importance: 5 });
  }
  status.textContent = 'Asking for this phone’s token…';
  await PushNotifications.register();
});

testButton.addEventListener('click', () =>
  server('POST', '/test', { title: 'Hello from your app', text: 'This push went through your server.' }).catch(
    (error) => (status.textContent = error.message),
  ),
);

signOutButton.addEventListener('click', async () => {
  if (!token) return;
  try {
    await server('DELETE', '/devices', { token });
    status.textContent = 'Signed out. This phone gets no pushes.';
  } catch (error) {
    status.textContent = (error as Error).message;
  }
});
