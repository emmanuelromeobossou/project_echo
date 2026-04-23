package io.echo.echo

import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine

class MainActivity : FlutterActivity() {

    companion object {
        // Home-screen widget + long-press app shortcut entry point. Reads the
        // clipboard (focus granted because the activity is launching) and
        // dispatches to Dart. Brings the app briefly to foreground because
        // Android 10+ blocks clipboard reads without focus.
        const val ACTION_WIDGET_PASTE = "io.echo.echo.action.WIDGET_PASTE"
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        ClipboardBackgroundChannel.register(flutterEngine, this)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        handleEchoIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleEchoIntent(intent)
    }

    private fun handleEchoIntent(intent: Intent?) {
        when (intent?.action) {
            ACTION_WIDGET_PASTE -> handleClipboardPaste()
            Intent.ACTION_PROCESS_TEXT -> handleProcessText(intent)
        }
    }

    private fun handleClipboardPaste() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
        val clip = cm.primaryClip ?: return
        if (clip.itemCount == 0) return
        val text = clip.getItemAt(0)?.coerceToText(this)?.toString()
        if (text.isNullOrEmpty()) return

        // Dart's BackgroundService routes share:text straight to
        // syncService.shareText (no clipboard dedup), so this works even if
        // the same text was just synced normally.
        ClipboardBackgroundChannel.dispatchSharedText(text)
        Toast.makeText(this, R.string.widget_paste_sent, Toast.LENGTH_SHORT).show()

        // Return to home so the widget/shortcut tap feels like a one-shot
        // action. ~500 ms buffer lets the Flutter engine process the dispatch
        // before we hide.
        window.decorView.postDelayed({ moveTaskToBack(true) }, 500)
    }

    private fun handleProcessText(intent: Intent) {
        val text = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()
        if (text.isNullOrEmpty()) {
            moveTaskToBack(true)
            return
        }
        ClipboardBackgroundChannel.dispatchSharedText(text)
        Toast.makeText(this, R.string.process_text_sent, Toast.LENGTH_SHORT).show()
        // Same back-to-caller dance as the widget path — the user is still in
        // the app they were reading (Chrome, Gmail, ...) so we don't steal
        // their context.
        window.decorView.postDelayed({ moveTaskToBack(true) }, 500)
    }
}
