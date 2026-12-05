# React Native (Expo)

On an iPhone, the push goes straight to Apple with your own Apple push key. On Android, it goes through Firebase. The app uses each phone's own token (`getDevicePushTokenAsync`), not Expo's push service.

```bash
cp ~/Downloads/google-services.json .   # your Firebase project's Android app
npm install
npm run ios       # or: npm run android
```

`app.json` holds the bundle ID, package name and Apple team. Change them to yours. The iOS and Android projects are made on the first run.

All the push code is in `App.tsx`: ask, get the token, give it to your server, report "delivered" and "opened". Start the [server](../server) first.
