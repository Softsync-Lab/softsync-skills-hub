import UserNotifications

/// Runs for each push before it shows, even when the app is closed (the push
/// carries `mutable-content`). It says "delivered" and adds the picture.
final class NotificationService: UNNotificationServiceExtension {
    private var handler: ((UNNotificationContent) -> Void)?
    private var content: UNMutableNotificationContent?

    override func didReceive(_ request: UNNotificationRequest, withContentHandler handler: @escaping (UNNotificationContent) -> Void) {
        self.handler = handler
        let content = (request.content.mutableCopy() as? UNMutableNotificationContent) ?? UNMutableNotificationContent()
        self.content = content
        let info = request.content.userInfo

        Task {
            if let id = info["delivery_id"] as? String {
                await report(deliveryId: id)
            }
            if let image = info["image"] as? String, let url = URL(string: image), !image.isEmpty,
               let attachment = await download(url) {
                content.attachments = [attachment]
            }
            handler(content)
        }
    }

    /// iOS is about to give up: show the push as it is.
    override func serviceExtensionTimeWillExpire() {
        if let handler, let content { handler(content) }
    }

    private func report(deliveryId: String) async {
        let server = (Bundle.main.object(forInfoDictionaryKey: "PushServerURL") as? String) ?? "http://localhost:8790"
        guard let url = URL(string: server)?.appendingPathComponent("/events") else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "content-type")
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["delivery_id": deliveryId, "event": "delivered"])
        _ = try? await URLSession.shared.data(for: request)
    }

    private func download(_ url: URL) async -> UNNotificationAttachment? {
        guard let (file, response) = try? await URLSession.shared.download(from: url) else { return nil }
        let ext = (response.suggestedFilename as NSString?)?.pathExtension ?? "jpg"
        let target = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).\(ext.isEmpty ? "jpg" : ext)")
        try? FileManager.default.moveItem(at: file, to: target)
        return try? UNNotificationAttachment(identifier: "image", url: target)
    }
}
