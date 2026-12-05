// Makes the iPhone and Android projects and wires pushes into them, so you
// don't have to open Xcode or Android Studio for it. Safe to run again.
//   npm run setup
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const run = (command) => execSync(command, { stdio: 'inherit' });
const team = process.env.APPLE_TEAM_ID || 'L5Y5G9MXUY';

// ── iPhone ────────────────────────────────────────────────────────────────
if (!existsSync('ios')) run('npx cap add ios');

// Capacitor's push plugin hears about the token from the app delegate.
const delegate = 'ios/App/App/AppDelegate.swift';
let swift = readFileSync(delegate, 'utf8');
if (!swift.includes('capacitorDidRegisterForRemoteNotifications')) {
  swift = swift.replace(
    /\n}\s*$/,
    `

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }
}
`,
  );
  writeFileSync(delegate, swift);
}

// The Push Notifications capability: debug builds use Apple's sandbox.
writeFileSync(
  'ios/App/App/App.entitlements',
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>aps-environment</key>
	<string>development</string>
</dict>
</plist>
`,
);
const project = 'ios/App/App.xcodeproj/project.pbxproj';
let pbx = readFileSync(project, 'utf8');
if (!pbx.includes('CODE_SIGN_ENTITLEMENTS')) {
  pbx = pbx.replaceAll(
    'INFOPLIST_FILE = App/Info.plist;',
    `INFOPLIST_FILE = App/Info.plist;\n\t\t\t\tCODE_SIGN_ENTITLEMENTS = App/App.entitlements;\n\t\t\t\tDEVELOPMENT_TEAM = ${team};`,
  );
  writeFileSync(project, pbx);
}

// A server on your Mac over plain http.
const plist = 'ios/App/App/Info.plist';
let info = readFileSync(plist, 'utf8');
if (!info.includes('NSAllowsLocalNetworking')) {
  info = info.replace(
    '<dict>',
    '<dict>\n\t<key>NSAppTransportSecurity</key>\n\t<dict>\n\t\t<key>NSAllowsLocalNetworking</key>\n\t\t<true/>\n\t</dict>',
  );
  writeFileSync(plist, info);
}

// ── Android ───────────────────────────────────────────────────────────────
if (!existsSync('android')) run('npx cap add android');
if (existsSync('google-services.json')) {
  copyFileSync('google-services.json', 'android/app/google-services.json');
} else {
  console.log('\nPut your Firebase google-services.json in this folder and run `npm run setup` again for Android.');
}

run('npx cap sync');
console.log('\nReady: npm run ios, or npm run android.');
