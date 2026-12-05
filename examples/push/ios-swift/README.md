# Native iPhone app (SwiftUI)

Gets pushes straight from Apple with your own Apple push key. No Firebase.

```bash
brew install xcodegen         # once
xcodegen                      # makes PushExample.xcodeproj from project.yml
open PushExample.xcodeproj
```

In `project.yml`, set `DEVELOPMENT_TEAM` (your Team ID) and `APP_BUNDLE_ID` (the bundle ID you connected in SoftSync), then run `xcodegen` again. Start the [server](../server) first, then press Run.

| File | What it does |
| --- | --- |
| `PushExample/PushExampleApp.swift` | Asks the person, gets Apple's token, gives it to your server; reports "opened" on a tap |
| `PushExample/PushServer.swift` | The only code that talks to your server |
| `PushExample/ContentView.swift` | The one screen |
| `NotificationService/NotificationService.swift` | Runs for every push, even when the app is closed: reports "delivered" and adds the picture |

The app is set up for debug builds (`aps-environment` = development). Connect the app in SoftSync with **Which builds: Development** while you run it from Xcode, and **Production** for TestFlight and the App Store.

On a real iPhone, `localhost` is the phone itself: set `PUSH_SERVER_URL` in `project.yml` to your server's public address.
