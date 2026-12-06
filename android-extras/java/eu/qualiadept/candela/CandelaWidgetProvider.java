package eu.qualiadept.candela;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;

public class CandelaWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "candela_widget_prefs";
    public static final String KEY_DATE_LABEL = "dateLabel";
    public static final String KEY_SAINT_TITLE = "saintTitle";
    public static final String KEY_FASTING_LABEL = "fastingLabel";
    public static final String KEY_CROSS_LEVEL = "crossLevel";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, CandelaWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateAppWidget(context, manager, id);
            }
        }
    }

    private static void updateAppWidget(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String dateLabel = prefs.getString(KEY_DATE_LABEL, "Calendar Ortodox");
        String saintTitle = prefs.getString(
            KEY_SAINT_TITLE,
            "Deschide Rânduiala pentru sfinții zilei"
        );
        String fastingLabel = prefs.getString(KEY_FASTING_LABEL, "Rânduiala zilei");
        String crossLevel = prefs.getString(KEY_CROSS_LEVEL, "none");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.candela_widget);
        views.setTextViewText(R.id.widget_date, dateLabel);
        views.setTextViewText(R.id.widget_saint, saintTitle);
        views.setTextViewText(R.id.widget_fasting, fastingLabel);

        int crossColor;
        String crossSymbol;
        switch (crossLevel) {
            case "red":
                crossColor = Color.parseColor("#8F1D21");
                crossSymbol = "✝ Sărbătoare cu cruce roșie";
                break;
            case "black":
                crossColor = Color.parseColor("#241D18");
                crossSymbol = "✝ Cruce neagră";
                break;
            case "blue":
                crossColor = Color.parseColor("#1F4E79");
                crossSymbol = "✝ Sfânt român";
                break;
            default:
                crossColor = Color.parseColor("#9C7A3C");
                crossSymbol = "✝ Rânduiala";
                break;
        }
        views.setTextViewText(R.id.widget_badge, crossSymbol);
        views.setTextColor(R.id.widget_badge, crossColor);

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
