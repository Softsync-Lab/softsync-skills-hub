# Push notifications to your own app

Send push notifications from SoftSync to the people who use **your** iPhone, Android or web app: by hand, from a campaign, or from an automation when a record changes or at a set time. Every push is kept on the person's record, and you see when it arrived and when it was opened.

This folder is a complete, working example in four kinds of app, plus the small server they all share:

| Folder | What it is | iPhone pushes go | Android pushes go |
| --- | --- | --- | --- |
| [`ios-swift/`](ios-swift) | Native iPhone app (SwiftUI) | straight to Apple | — |
| [`android-kotlin/`](android-kotlin) | Native Android app (Kotlin) | — | through Firebase |
| [`capacitor/`](capacitor) | One web app for both phones (Capacitor) | straight to Apple | through Firebase |
| [`react-native/`](react-native) | One React Native app for both phones (Expo) | straight to Apple | through Firebase |
| [`server/`](server) | Your app's small server. It holds the workspace key. | | |

## How it fits together

```
 your app ──► your server ──► SoftSync ──► Apple / Firebase ──► the phone
   │               ▲                                              │
   └── "delivered", "opened" ─┘                                   │
                   ▲───────────────────────── a tap ──────────────┘
```

1. The person allows notifications. The app gets the phone's push token and gives it to **your server**, together with who is signed in.
2. Your server keeps the token in SoftSync with the workspace API key. The person is found by their **App user ID** (a field on the contact). The phone app never sees the key.
3. SoftSync sends a push to every phone and browser the person uses: straight to Apple with your own Apple push key, and through Firebase for Android.
4. The app tells your server "delivered" when the push arrives and "opened" when the person taps it. The push on their record moves from Sent to Delivered to Read.

## Set it up once

### 1. Your Apple and Google keys

- **Apple** (iPhone): in your Apple Developer account, create an App ID with *Push Notifications* on, and a key with *Apple Push Notifications service (APNs)*. Download the `.p8` file (Apple lets you download it only once) and note its **Key ID** and your **Team ID**.
- **Firebase** (Android): create a Firebase project, add an Android app with your package name and download its `google-services.json`. Under *Project settings → Service accounts*, create a private key (a `.json` file).
- **React Native and Capacitor only:** both use Apple directly on iPhone, so the Apple key above is all they need there.

### 2. Connect your app in SoftSync

*Settings → Integrations → Push notifications → Connect*. The setup asks one thing at a time and only for the keys your app needs:

1. **Your app**: give it a name and tick where people use it: Android phones, iPhone and iPad, web browsers.
2. **Your iPhone app** (only if you ticked iPhone): send through Firebase, or straight from Apple.
3. **Firebase key** (Android, or iPhone through Firebase): the service account `.json` file, pasted whole.
4. **Apple push key** (iPhone straight from Apple): the `.p8` file pasted whole, its Key ID and Team ID from the Apple key page, your Bundle ID (e.g. `com.yourcompany.app`), and which builds: **Development** for apps you run from Xcode, **Production** for TestFlight and the App Store.
5. **Web push keys** (only if you ticked web browsers).

So an Android-only app adds just the Firebase key, and an iPhone-only app adds either the Firebase key or the Apple key, never both. These examples use Firebase on Android and Apple straight on iPhone.

SoftSync checks the keys with Apple and Google before it saves them. The keys are stored as secrets and are never shown again.

### 3. Run the server

```bash
cd server
cp .env.example .env      # add a workspace API key (Settings → API keys)
npm start                 # http://localhost:8790
```

The server finds your connected app by itself. Make the API key as the person who connected the app.

### 4. Run an app

Each folder's README has the steps. In short:

| App | Run it |
| --- | --- |
| Native iPhone | `cd ios-swift && xcodegen && open PushExample.xcodeproj`, set your team and bundle ID, then Run |
| Native Android | put `google-services.json` in `android-kotlin/app/`, then `./gradlew installDebug` |
| Capacitor | put `google-services.json` in `capacitor/`, `npm install`, `npm run setup`, then `npm run ios` or `npm run android` |
| React Native | put `google-services.json` in the folder, `npm install`, then `npm run ios` or `npm run android` |

Then, in the app:

1. Type the id your app knows the person by (on the contact, the **App user ID** field must match it).
2. Tap **Allow notifications**. The screen says *This phone gets pushes for …*.
3. Tap **Send me a test push**, or send one from SoftSync (next section).
4. Tap the push. On the contact in SoftSync, the push now shows as **Read**.

The iOS simulator gets real pushes from Apple on a Mac with Apple silicon. The Android emulator needs a system image with Google Play. All four apps are tested on the iOS 27 simulator and an Android 15 emulator, with Capacitor 9 and Expo 58.

## Send pushes from SoftSync

**Want it ready-made?** The [push cookbook](cookbook) has eleven recipes (an order confirmed, a ticket solved, a welcome when a contact becomes active, a reminder the evening before, a push right at the pickup time, a monthly reminder on each person's own day…). Each comes as a workflow file you install with one command, and as one sentence to copy into Autopilot.

### By hand

Open a contact that has an **App user ID**, choose **Push** and write the message. It goes to all their phones and browsers at once.

### When a record changes

Make an automation in **Autopilot**:

1. **How does it start?** → **When something changes**. Pick the table (for example *Deals*) and what should happen (for example, the stage changes to *Won*).
2. Add the step **Send message**. *Send as* **Push**, the contact on the record as the person, and write the message. You can put the record's own values in the text, such as its order number.
3. Optional: under **Channel options**, add `{"title": "Order update", "link": "yourapp://orders/123"}`. The title shows in bold, and a tap opens the link in your app.

Good for: an order or booking that changes status, a ticket that gets an answer, a deal that moves to the next step.

### At a set time

- **On a schedule**: **How does it start?** → **On a schedule** (hourly, daily, weekly, monthly), then **Find Records** for the people (for example, everyone whose trial ends in 3 days) and **Send message** as **Push** to each.
- **Some time after something happens**: start **When something changes**, add **Wait** (for example 2 days) or **Wait until** (for example the record's due date), then **Send message** as **Push**.

Good for: reminders the day before a booking, a nudge when a trial is about to end, a weekly summary.

People who turned pushes off (the contact's *Push opted out* is set) are skipped. A push to someone with no phone registered is not sent, and the automation's run says so.

## What each button does

| Button | Goes to | Back again |
| --- | --- | --- |
| **Allow notifications** | The phone's own permission question | Answering it returns to the same screen, with the result under the button |
| **Send me a test push** | Your server, then SoftSync | Stays on the screen; the push arrives as a banner |
| Tapping a push | Opens the app on the same screen, or the push's link if it has one | The phone's own back gesture |
| **Sign out** | Your server forgets this phone | Stays on the screen; **Allow notifications** registers it again |

## Good to know

- **Development or production:** an app run from Xcode gets *development* tokens, which only work with **Which builds: Development**. TestFlight and App Store builds need **Production**. Mixing them up gives "BadDeviceToken".
- **Gone phones are forgotten:** when Apple or Firebase says a token no longer exists (the app was deleted), SoftSync removes that phone.
- **"Delivered" on Android** is reported while the app is open, and when the person opens the app from the push. When the app is closed, Android shows the push by itself and the app is not told until it is tapped.
- **Your own sign-in:** the server takes the person from an `x-user` header so the example runs without a sign-in. Replace `userOf()` in `server/server.mjs` with your own check before you ship.
- **A server on the internet:** a real phone can't reach `localhost`. Run the server somewhere public (with https) and set its address in the app.
