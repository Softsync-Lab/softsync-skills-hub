import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Must match your Apple App ID and the Android app in your Firebase project.
  appId: 'ai.softsync.pushexample',
  appName: 'Push Example',
  webDir: 'dist',
  // The example talks to a server on your computer over plain http.
  server: { cleartext: true },
  plugins: {
    // Calls go through the phone, not the web view: no browser rules on
    // http addresses or other origins.
    CapacitorHttp: { enabled: true },
    PushNotifications: {
      // Show a push as a banner while the app is open, too (iOS).
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
