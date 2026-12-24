package com.gftwo.bygf;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.Calendar;

/**
 * Penyegar widget yang bergantung waktu (kacamata, kaset, langit, precious, jam).
 * Dipanggil oleh alarm (tengah malam atau 15 menit sekali) dan oleh siaran sistem
 * (tanggal / jam / zona waktu berubah). Alarm tidak tepat waktu sehingga hemat baterai;
 * bisa terlambat beberapa menit, terutama saat HP dalam mode hemat daya.
 */
public class WidgetTick extends BroadcastReceiver {
    static final String ACTION = "com.gftwo.bygf.WIDGET_TICK";

    @Override
    public void onReceive(Context c, Intent in) {
        try {
            // updateTime memanggil onUpdate tiap widget, yang menjadwalkan alarm berikutnya
            BygfWidgets.updateTime(c);
        } catch (Exception ignored) {
            // satu kegagalan tidak boleh mematikan rantai penyegaran
        }
    }

    /** Jadwalkan penyegaran berikutnya: tengah malam atau 15 menit lagi, mana yang lebih dulu. */
    static void schedule(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Calendar m = Calendar.getInstance();
            m.add(Calendar.DAY_OF_YEAR, 1);
            m.set(Calendar.HOUR_OF_DAY, 0);
            m.set(Calendar.MINUTE, 0);
            m.set(Calendar.SECOND, 2);
            m.set(Calendar.MILLISECOND, 0);
            long next = Math.min(System.currentTimeMillis() + 15L * 60L * 1000L, m.getTimeInMillis());
            Intent i = new Intent(c, WidgetTick.class).setAction(ACTION);
            PendingIntent pi = PendingIntent.getBroadcast(c, 7301, i, BaseWidget.flags());
            am.set(AlarmManager.RTC, next, pi);
        } catch (Exception ignored) {
            // tanpa alarm, widget tetap diperbarui tiap 30 menit oleh sistem dan saat BYgf dibuka
        }
    }
}
