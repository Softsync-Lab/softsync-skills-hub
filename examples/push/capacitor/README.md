# Capacitor (one web app, both phones)

On an iPhone, the push goes straight to Apple with your own Apple push key. On Android, it goes through Firebase.

```bash
cp ~/Downloads/google-services.json .   # your Firebase project's Android app
npm install
npm run setup     # makes the ios/ and android/ projects and wires pushes in
npm run ios       # or: npm run android
```

`npm run setup` does the native part for you: it adds the two app delegate methods Capacitor's push plugin needs on iPhone, turns on Push Notifications, and copies `google-services.json` into the Android project. Set `APPLE_TEAM_ID` first if your team is not the example's.

All the push code is in `src/main.ts`: ask, get the token, give it to your server, report "delivered" and "opened". Start the [server](../server) first.
