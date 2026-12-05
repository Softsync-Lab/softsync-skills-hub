import Foundation

/// Talks to your own small server (examples/push/server), never to SoftSync
/// directly: the workspace key stays on the server.
enum PushServer {
    static var url: URL {
        let configured = Bundle.main.object(forInfoDictionaryKey: "PushServerURL") as? String
        return URL(string: configured ?? "http://localhost:8790")!
    }

    /// Keeps this phone's Apple push token for the signed-in person.
    static func register(token: String, user: String) async throws {
        try await call("PUT", "/devices", user: user, body: [
            "token": token,
            "platform": "ios",
            // Straight to Apple with your own push key, no Firebase needed.
            "provider": "apple",
            "app_version": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
            "locale": Locale.current.identifier,
        ])
    }

    /// Stops pushes to this phone (on sign-out).
    static func unregister(token: String, user: String) async throws {
        try await call("DELETE", "/devices", user: user, body: ["token": token])
    }

    /// "delivered" when the push arrives, "opened" when the person taps it.
    static func report(_ event: String, deliveryId: String) async {
        try? await call("POST", "/events", user: nil, body: ["delivery_id": deliveryId, "event": event])
    }

    /// For trying it out: asks the server to send one push to you.
    static func sendTest(user: String) async throws {
        try await call("POST", "/test", user: user, body: ["title": "Hello from your app", "text": "This push went through your server."])
    }

    private static func call(_ method: String, _ path: String, user: String?, body: [String: Any]) async throws {
        var request = URLRequest(url: url.appendingPathComponent(path))
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "content-type")
        // Stands in for your own sign-in; see userOf() in the server.
        if let user { request.setValue(user, forHTTPHeaderField: "x-user") }
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            throw PushError.server(status, String(data: data, encoding: .utf8) ?? "")
        }
    }
}

enum PushError: LocalizedError {
    case server(Int, String)
    var errorDescription: String? {
        switch self {
        case let .server(status, body): return "The server answered \(status): \(body)"
        }
    }
}
