import SwiftUI

struct ContentView: View {
    @EnvironmentObject var push: PushState
    @EnvironmentObject var delegate: AppDelegate

    var body: some View {
        NavigationStack {
            Form {
                Section("Signed in as") {
                    TextField("Your user id", text: $push.user)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .accessibilityIdentifier("user")
                }
                Section {
                    Button("Allow notifications") { Task { await delegate.allowPushes() } }
                        .accessibilityIdentifier("allow")
                    Text(push.status)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                        .accessibilityIdentifier("status")
                }
                Section {
                    Button("Send me a test push") {
                        Task {
                            do { try await PushServer.sendTest(user: push.user) }
                            catch { push.status = error.localizedDescription }
                        }
                    }
                    .disabled(push.token == nil)
                    .accessibilityIdentifier("test")
                }
                if let last = push.lastPush {
                    Section("Last push") {
                        Text(last).accessibilityIdentifier("last")
                    }
                }
                Section {
                    Button("Sign out", role: .destructive) { Task { await delegate.signOut() } }
                        .disabled(push.token == nil)
                }
            }
            .navigationTitle("Push example")
            .disabled(push.busy)
        }
    }
}
