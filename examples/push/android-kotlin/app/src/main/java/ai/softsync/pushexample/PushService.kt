package ai.softsync.pushexample

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * Firebase calls this while the app is open. (When it is closed, Android shows
 * the push by itself and the tap opens MainActivity with the push's data.)
 */
class PushService : FirebaseMessagingService() {

    /** Firebase gave this phone a new token: keep it on your server. */
    override fun onNewToken(token: String) {
        val user = getSharedPreferences("push", MODE_PRIVATE).getString("user", null) ?: return
        CoroutineScope(Dispatchers.IO).launch { runCatching { PushServer.register(token, user) } }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val deliveryId = message.data["delivery_id"]
        if (!deliveryId.isNullOrEmpty()) {
            CoroutineScope(Dispatchers.IO).launch { PushServer.report("delivered", deliveryId) }
        }
        val title = message.notification?.title ?: getString(R.string.app_name)
        val text = message.notification?.body.orEmpty()
        LastPush.set(this, "$title: $text")
        show(this, title, text, message.data)
    }

    companion object {
        fun ensureChannel(context: Context) {
            val manager = context.getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(
                NotificationChannel(
                    context.getString(R.string.channel_id),
                    context.getString(R.string.channel_name),
                    NotificationManager.IMPORTANCE_HIGH,
                ),
            )
        }

        /** Shows the push; a tap opens the app with its data, like Android does. */
        fun show(context: Context, title: String, text: String, data: Map<String, String>) {
            ensureChannel(context)
            val open = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
                data.forEach { (key, value) -> putExtra(key, value) }
            }
            val tap = PendingIntent.getActivity(
                context, System.currentTimeMillis().toInt(), open,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
            val notification = NotificationCompat.Builder(context, context.getString(R.string.channel_id))
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(text)
                .setAutoCancel(true)
                .setContentIntent(tap)
                .build()
            context.getSystemService(NotificationManager::class.java)
                .notify(System.currentTimeMillis().toInt(), notification)
        }
    }
}

/** The last push, for the screen. */
object LastPush {
    var listener: ((String) -> Unit)? = null
    fun set(context: Context, value: String) {
        context.getSharedPreferences("push", Context.MODE_PRIVATE).edit().putString("last", value).apply()
        listener?.invoke(value)
    }
    fun get(context: Context) = context.getSharedPreferences("push", Context.MODE_PRIVATE).getString("last", null)
}
