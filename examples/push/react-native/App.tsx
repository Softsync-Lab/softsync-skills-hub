import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';

// Your small server (examples/push/server). The app never holds the workspace key.
const SERVER =
  process.env.EXPO_PUBLIC_PUSH_SERVER_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:8790' : 'http://localhost:8790');

// Show a push as a banner while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function server(method: string, path: string, body: object, user?: string) {
  const response = await fetch(`${SERVER}${path}`, {
    method,
    // `x-user` stands in for your own sign-in; see userOf() in the server.
    headers: { 'content-type': 'application/json', ...(user ? { 'x-user': user } : {}) },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}: ${await response.text()}`);
}

/** "delivered" when the push arrives, "opened" when the person taps it. */
function report(event: 'delivered' | 'opened', notification: Notifications.Notification) {
  // Android: in the push's data. iPhone: in Apple's own payload, next to "aps".
  const trigger = notification.request.trigger as { payload?: Record<string, unknown> } | null;
  const id = notification.request.content.data?.delivery_id ?? trigger?.payload?.delivery_id;
  if (typeof id === 'string' && id) server('POST', '/events', { delivery_id: id, event }).catch(() => {});
}

export default function App() {
  const [user, setUser] = useState('demo-user');
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState('Not registered yet');
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    // A push while the app is open.
    const received = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body } = notification.request.content;
      setLast(`${title ?? ''}: ${body ?? ''}`);
      report('delivered', notification);
    });
    // 3. The person tapped a push (the app may have been closed).
    const tapped = Notifications.addNotificationResponseReceivedListener(({ notification }) => {
      const { title, body, data } = notification.request.content;
      setLast(`Opened · ${title ?? ''}: ${body ?? ''}`);
      report('delivered', notification);
      report('opened', notification);
      if (typeof data?.link === 'string' && data.link) Linking.openURL(data.link);
    });
    return () => {
      received.remove();
      tapped.remove();
    };
  }, []);

  // 1. Ask the person, then 2. keep this phone's token on your server.
  async function allow() {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('updates', {
          name: 'Updates',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }
      const { granted } = await Notifications.requestPermissionsAsync();
      if (!granted) return setStatus('Notifications are off. Turn them on in Settings.');
      setStatus('Asking for this phone’s token…');
      // The phone's own token: Apple's on an iPhone, Firebase's on Android.
      const device = await Notifications.getDevicePushTokenAsync();
      await server(
        'PUT',
        '/devices',
        {
          token: device.data,
          platform: Platform.OS,
          provider: Platform.OS === 'ios' ? 'apple' : 'firebase',
        },
        user,
      );
      setToken(device.data);
      setStatus(`This phone gets pushes for ${user}`);
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  const sendTest = () =>
    server('POST', '/test', { title: 'Hello from your app', text: 'This push went through your server.' }, user).catch(
      (error) => setStatus(error.message),
    );

  async function signOut() {
    if (!token) return;
    try {
      await server('DELETE', '/devices', { token }, user);
      setStatus('Signed out. This phone gets no pushes.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.page}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Push example</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Signed in as</Text>
            <TextInput style={styles.input} value={user} onChangeText={setUser} autoCapitalize="none" autoCorrect={false} />
          </View>
          <View style={styles.card}>
            <Button label="Allow notifications" onPress={allow} />
            <Text style={styles.status}>{status}</Text>
          </View>
          <View style={styles.card}>
            <Button label="Send me a test push" onPress={sendTest} disabled={!token} />
          </View>
          {last ? (
            <View style={styles.card}>
              <Text style={styles.label}>Last push</Text>
              <Text>{last}</Text>
            </View>
          ) : null}
          <Button label="Sign out" onPress={signOut} disabled={!token} quiet />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Button({ label, onPress, disabled, quiet }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, quiet && styles.quiet, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, quiet && styles.quietText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f6f8' },
  content: { padding: 24 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  label: { fontSize: 13, color: '#666', marginBottom: 6 },
  input: { fontSize: 16, padding: 10, borderWidth: 1, borderColor: '#ddd', borderRadius: 8 },
  status: { fontSize: 13, color: '#666', marginTop: 10 },
  button: { backgroundColor: '#2563eb', borderRadius: 8, padding: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16 },
  quiet: { backgroundColor: 'transparent' },
  quietText: { color: '#dc2626' },
  disabled: { opacity: 0.4 },
});
