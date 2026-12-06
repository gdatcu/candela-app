package eu.qualiadept.candela;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "CandelaWidget")
public class CandelaWidgetPlugin extends Plugin {

    @PluginMethod
    public void updateWidget(PluginCall call) {
        String dateLabel = call.getString("dateLabel", "Calendar Ortodox");
        String saintTitle = call.getString("saintTitle", "Calendar Ortodox");
        String fastingLabel = call.getString("fastingLabel", "");
        String crossLevel = call.getString("crossLevel", "none");

        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(
            CandelaWidgetProvider.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs.edit()
            .putString(CandelaWidgetProvider.KEY_DATE_LABEL, dateLabel)
            .putString(CandelaWidgetProvider.KEY_SAINT_TITLE, saintTitle)
            .putString(CandelaWidgetProvider.KEY_FASTING_LABEL, fastingLabel)
            .putString(CandelaWidgetProvider.KEY_CROSS_LEVEL, crossLevel)
            .apply();

        CandelaWidgetProvider.updateAllWidgets(context);
        call.resolve();
    }
}
