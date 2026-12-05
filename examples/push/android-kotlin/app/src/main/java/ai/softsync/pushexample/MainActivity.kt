package ai.softsync.pushexample

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.google.firebase.messaging.FirebaseMessaging
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class MainActivity : AppCompatActivity() {
    private lateinit var user: EditText
    private lateinit var status: TextView
    private lateinit var last: TextView
    private lateinit var test: Button
    private lateinit var signOut: Button
    private var token: String? = null

    private val prefs by lazy { getSharedPreferences("push", MODE_PRIVATE) }

    // Android 13+: ask the person first.
    private val askPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) register() else status.setText(R.string.denied)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        user = findViewById(R.id.user)
        status = findViewById(R.id.status)
        last = findViewById(R.id.last)
        test = findViewById(R.id.test)
        signOut = findViewById(R.id.signOut)
        PushService.ensureChannel(this)

        user.setText(prefs.getString("user", "demo-user"))
        last.text = LastPush.get(this).orEmpty()
        LastPush.listener = { value -> runOnUiThread { last.text = value } }

        findViewById<Button>(R.id.allow).setOnClickListener { allowPushes() }
        test.setOnClickListener {
            lifecycleScope.launch {
                runCatching {
                    PushServer.sendTest(currentUser(), getString(R.string.test_title), getString(R.string.test_text))
                }.onFailure { status.text = it.message }
            }
        }
        signOut.setOnClickListener {
            val token = token ?: return@setOnClickListener
            lifecycleScope.launch {
                runCatching { PushServer.unregister(token, currentUser()) }
                    .onSuccess { status.setText(R.string.signed_out) }
                    .onFailure { status.text = it.message }
            }
        }
        opened(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        opened(intent)
    }

    override fun onDestroy() {
        LastPush.listener = null
        super.onDestroy()
    }

    private fun currentUser() = user.text.toString().trim().ifEmpty { "demo-user" }

    /** 1. Ask the person (Android 13+), then get this phone's token. */
    private fun allowPushes() {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            askPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            register()
        }
    }

    /** 2. Keep the token on your server for this person. */
    private fun register() {
        lifecycleScope.launch {
            runCatching {
                val token = FirebaseMessaging.getInstance().token.await()
                PushServer.register(token, currentUser())
                token
            }.onSuccess {
                token = it
                prefs.edit().putString("user", currentUser()).apply()
                status.text = getString(R.string.registered, currentUser())
                test.isEnabled = true
                signOut.isEnabled = true
            }.onFailure { status.text = it.message }
        }
    }

    /** 3. The app was opened from a push: say so, and open its link. */
    private fun opened(intent: Intent?) {
        val deliveryId = intent?.getStringExtra("delivery_id") ?: return
        intent.removeExtra("delivery_id")
        lifecycleScope.launch {
            // Closed app: Android showed it, so this is the first word of it.
            PushServer.report("delivered", deliveryId)
            PushServer.report("opened", deliveryId)
        }
        val link = intent.getStringExtra("link")
        if (!link.isNullOrEmpty()) startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(link)))
    }
}
