package ai.softsync.pushexample

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Talks to your own small server (examples/push/server), never to SoftSync
 * directly: the workspace key stays on the server.
 */
object PushServer {
    private val base = BuildConfig.PUSH_SERVER_URL.trimEnd('/')

    /** Keeps this phone's Firebase token for the signed-in person. */
    suspend fun register(token: String, user: String) = call(
        "PUT", "/devices", user,
        JSONObject()
            .put("token", token)
            .put("platform", "android")
            .put("provider", "firebase")
            .put("app_version", BuildConfig.VERSION_NAME)
            .put("os", "Android ${android.os.Build.VERSION.RELEASE}")
            .put("model", android.os.Build.MODEL),
    )

    /** Stops pushes to this phone (on sign-out). */
    suspend fun unregister(token: String, user: String) =
        call("DELETE", "/devices", user, JSONObject().put("token", token))

    /** "delivered" when the push arrives, "opened" when the person taps it. */
    suspend fun report(event: String, deliveryId: String) {
        runCatching {
            call("POST", "/events", null, JSONObject().put("delivery_id", deliveryId).put("event", event))
        }
    }

    /** For trying it out: asks the server to send one push to you. */
    suspend fun sendTest(user: String, title: String, text: String) =
        call("POST", "/test", user, JSONObject().put("title", title).put("text", text))

    private suspend fun call(method: String, path: String, user: String?, body: JSONObject) =
        withContext(Dispatchers.IO) {
            val connection = URL(base + path).openConnection() as HttpURLConnection
            connection.requestMethod = method
            connection.doOutput = true
            connection.setRequestProperty("content-type", "application/json")
            // Stands in for your own sign-in; see userOf() in the server.
            if (user != null) connection.setRequestProperty("x-user", user)
            connection.outputStream.use { it.write(body.toString().toByteArray()) }
            val status = connection.responseCode
            val answer = (if (status < 400) connection.inputStream else connection.errorStream)
                ?.bufferedReader()?.use { it.readText() }.orEmpty()
            connection.disconnect()
            if (status !in 200..299) error("The server answered $status: $answer")
        }
}
