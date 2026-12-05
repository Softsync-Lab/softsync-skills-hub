import SwiftUI
import UserNotifications

@main
struct PushExampleApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var delegate

    var body: some Scene {
        WindowGroup {
            ContentView().environmentObject(delegate.push)
        }
    }
}

/// What the screen shows: whether this phone can get pushes, and the last one.
@MainActor
final class PushState: ObservableObject {
    @Published var user = UserDefaults.standard.string(forKey: "user") ?? "demo-user"
    @Published var token: String?
    @Published var status = "Not registered yet"
    @Published var lastPush: String?
    @Published var busy = false
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate, ObservableObject {
    let push = PushState()

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    /// 1. Ask the person, then ask Apple for this phone's token.
    @MainActor
    func allowPushes() async {
        push.busy = true
        defer { push.busy = false }
        do {
            let granted = try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
            guard granted else {
                push.status = "Notifications are off. Turn them on in Settings."
                return
            }
            push.status = "Asking Apple for this phone's token…"
            UIApplication.shared.registerForRemoteNotifications()
        } catch {
            push.status = error.localizedDescription
        }
    }

    /// 2. Apple gave a token: keep it on your server for this person.
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        let token = deviceToken.map { String(format: "%02x", $0) }.joined()
        Task { @MainActor in
            push.token = token
            do {
                try await PushServer.register(token: token, user: push.user)
                UserDefaults.standard.set(push.user, forKey: "user")
                push.status = "This phone gets pushes for \(push.user)"
            } catch {
                push.status = error.localizedDescription
            }
        }
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        Task { @MainActor in push.status = "Apple gave no token: \(error.localizedDescription)" }
    }

    /// A push while the app is open: show it, and say it arrived. (When the app
    /// is closed, the notification extension says it.)
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        let content = notification.request.content
        await MainActor.run { push.lastPush = "\(content.title): \(content.body)" }
        if let id = content.userInfo["delivery_id"] as? String {
            await PushServer.report("delivered", deliveryId: id)
        }
        return [.banner, .sound, .list]
    }

    /// 3. The person tapped the push: say it was opened, and open its link.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        let info = response.notification.request.content.userInfo
        let content = response.notification.request.content
        await MainActor.run { push.lastPush = "Opened · \(content.title): \(content.body)" }
        if let id = info["delivery_id"] as? String {
            await PushServer.report("opened", deliveryId: id)
        }
        if let link = info["link"] as? String, let url = URL(string: link), !link.isEmpty {
            await MainActor.run { UIApplication.shared.open(url) }
        }
    }

    /// Sign-out: this phone stops getting this person's pushes.
    @MainActor
    func signOut() async {
        guard let token = push.token else { return }
        do {
            try await PushServer.unregister(token: token, user: push.user)
            push.status = "Signed out. This phone gets no pushes."
        } catch {
            push.status = error.localizedDescription
        }
    }
}
