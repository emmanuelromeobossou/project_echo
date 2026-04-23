package io.echo.echo

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

// Home-screen widget: a single-tap button that pushes the current clipboard
// content to the user's other Echo devices.
//
// Design constraint: Android 10+ blocks clipboard reads from apps without
// focus, so the tap MUST launch MainActivity (which then reads the clipboard
// and dispatches to the Flutter side). MainActivity immediately calls
// moveTaskToBack() after dispatching, so from the user's perspective the app
// flashes for a few hundred ms and they land back on the launcher.
class EchoShareWidget : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (id in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.widget_share)

            val intent = Intent(context, MainActivity::class.java).apply {
                action = MainActivity.ACTION_WIDGET_PASTE
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
            }
            val pending = PendingIntent.getActivity(
                context,
                id,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pending)

            appWidgetManager.updateAppWidget(id, views)
        }
    }
}
