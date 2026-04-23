package io.echo.echo

import android.content.Context
import android.os.Handler
import android.os.Looper
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

// Bridges the native foreground service and the Flutter engine.
//   Flutter → native: start/stop the ClipboardBackgroundService
//   native  → Flutter: forward OnPrimaryClipChangedListener events as
//                      `clipboard:change` invocations so sync_service can push
//                      them to peers instantly.
//
// Held statically so the native service can dispatch events even if the
// MainActivity is paused but the engine is still warm (cache hit on resume).
object ClipboardBackgroundChannel {

    const val CHANNEL_NAME = "io.echo.echo/background"
    private val mainHandler = Handler(Looper.getMainLooper())
    private var channel: MethodChannel? = null

    fun register(engine: FlutterEngine, context: Context) {
        val appContext = context.applicationContext
        val ch = MethodChannel(engine.dartExecutor.binaryMessenger, CHANNEL_NAME)
        channel = ch
        ch.setMethodCallHandler { call, result ->
            when (call.method) {
                "start" -> {
                    ClipboardBackgroundService.start(appContext)
                    result.success(true)
                }
                "stop" -> {
                    ClipboardBackgroundService.stop(appContext)
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }
    }

    fun dispatchClipboardText(text: String) {
        // MethodChannel calls must run on the platform thread.
        mainHandler.post {
            channel?.invokeMethod("clipboard:change", mapOf("text" to text))
        }
    }

    // Widget "send clipboard" path. Bypasses the clipboard change dedup on
    // the Dart side because the user explicitly tapped the widget button.
    fun dispatchSharedText(text: String) {
        mainHandler.post {
            channel?.invokeMethod("share:text", mapOf("text" to text))
        }
    }
}
