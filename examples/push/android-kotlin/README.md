# Native Android app (Kotlin)

Gets pushes through Firebase.

1. Download `google-services.json` from your Firebase project (*Project settings → Your apps → Android*) into `app/`.
2. Start the [server](../server).
3. Start an emulator with Google Play (or plug in a phone), then:

```bash
./gradlew installDebug
```

The package name in `app/build.gradle.kts` (`applicationId`) must match the Android app in your Firebase project.

| File | What it does |
| --- | --- |
| `MainActivity.kt` | Asks the person (Android 13+), gets Firebase's token, gives it to your server; reports "opened" when the app is opened from a push |
| `PushService.kt` | Shows a push while the app is open and reports "delivered"; keeps a renewed token |
| `PushServer.kt` | The only code that talks to your server |

The emulator reaches your computer as `10.0.2.2`. For a real phone, build with your server's address:

```bash
./gradlew installDebug -PpushServerUrl=https://push.example.com
```
