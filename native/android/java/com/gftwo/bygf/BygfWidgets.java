package com.gftwo.bygf;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Penyimpanan data widget (dikirim dari aplikasi web) + pembaruan semua widget. */
public final class BygfWidgets {
    private static final String PREFS = "bygf_widget";
    private static final String KEY_JSON = "json";
    private static final String KEY_HIDE = "hide_balance";
    private static final String KEY_PEND = "pending";

    private BygfWidgets() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void save(Context c, String json) {
        prefs(c).edit().putString(KEY_JSON, json == null ? "" : json).apply();
    }

    /** Data terakhir dari aplikasi, atau null bila belum ada / rusak. */
    public static JSONObject load(Context c) {
        try {
            String s = prefs(c).getString(KEY_JSON, "");
            return (s == null || s.length() == 0) ? null : new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    public static boolean isBalanceHidden(Context c) {
        return prefs(c).getBoolean(KEY_HIDE, false);
    }

    public static void toggleBalanceHidden(Context c) {
        prefs(c).edit().putBoolean(KEY_HIDE, !isBalanceHidden(c)).apply();
    }

    /* ---- antrean ceklis dari widget "Hari ini" ----
     * Widget hanya bisa mengubah tampilannya sendiri; ceklis disimpan di sini (kunci -> aksi) dan baru diterapkan ke data
     * aplikasi saat BYgf dibuka (takeActions -> diterapkan di JS -> ack). Menunggu = tetap tampil tercentang di widget. */
    private static JSONObject pendingMap(Context c) {
        try {
            String s = prefs(c).getString(KEY_PEND, "");
            return (s == null || s.length() == 0) ? new JSONObject() : new JSONObject(s);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private static void savePending(Context c, JSONObject o) {
        prefs(c).edit().putString(KEY_PEND, o.toString()).apply();
    }

    /** Status selesai yang tampil: ceklis yang menunggu menimpa data terakhir dari aplikasi. */
    public static synchronized boolean effectiveDone(Context c, String key, boolean base) {
        JSONObject o = pendingMap(c).optJSONObject(key);
        return o != null ? o.optBoolean("done", base) : base;
    }

    /** Balik status satu butir. Bila hasilnya sama dengan data aplikasi, antreannya dihapus (tidak ada yang perlu diterapkan). */
    public static synchronized void toggleItem(Context c, String key, String kind, String src, String id, String date, boolean base) {
        try {
            JSONObject all = pendingMap(c);
            boolean now = !effectiveDone(c, key, base);
            if (now == base) {
                all.remove(key);
            } else {
                JSONObject a = new JSONObject();
                a.put("key", key);
                a.put("k", kind);
                a.put("s", src);
                a.put("i", id);
                a.put("d", date);
                a.put("done", now);
                all.put(key, a);
            }
            savePending(c, all);
        } catch (Exception ignored) {
            // gagal menyimpan satu ceklis tidak boleh merusak widget
        }
    }

    /** Daftar aksi yang menunggu (JSON array). Belum dihapus sebelum ackActions dipanggil. */
    public static synchronized String pendingActions(Context c) {
        JSONArray arr = new JSONArray();
        JSONObject all = pendingMap(c);
        java.util.Iterator<String> it = all.keys();
        while (it.hasNext()) {
            JSONObject a = all.optJSONObject(it.next());
            if (a != null) arr.put(a);
        }
        return arr.toString();
    }

    /** Hapus aksi yang sudah diterapkan aplikasi; aksi yang berubah lagi sesudahnya (ceklis dibalik) dibiarkan. */
    public static synchronized void ackActions(Context c, String json) {
        try {
            JSONArray done = new JSONArray(json == null ? "[]" : json);
            JSONObject all = pendingMap(c);
            for (int i = 0; i < done.length(); i++) {
                JSONObject d = done.optJSONObject(i);
                if (d == null) continue;
                String key = d.optString("key", "");
                JSONObject cur = all.optJSONObject(key);
                if (cur != null && cur.optBoolean("done") == d.optBoolean("done")) all.remove(key);
            }
            savePending(c, all);
        } catch (Exception ignored) {
            // JSON rusak: biarkan antrean utuh
        }
    }

    private static final Class<?>[] PROVIDERS = {
        TodayWidget.class, TasksWidget.class, BalanceWidget.class, ClassWidget.class, WearWidget.class, NoteWidget.class
    };

    /** Widget yang isinya hanya bergantung pada waktu (tanggal, jam, kalender, baterai), bukan data aplikasi. */
    private static final Class<?>[] TIME_PROVIDERS = {
        GlassesWidget.class, CassetteWidget.class, CloudWidget.class, PreciousWidget.class, ClockWidget.class
    };

    /** Gambar ulang semua widget yang terpasang di homescreen. */
    public static void updateAll(Context c) {
        refresh(c, PROVIDERS);
        refresh(c, TIME_PROVIDERS);
    }

    /** Gambar ulang hanya widget berbasis waktu; true bila ada yang terpasang. */
    public static boolean updateTime(Context c) {
        return refresh(c, TIME_PROVIDERS);
    }

    private static boolean refresh(Context c, Class<?>[] list) {
        boolean any = false;
        AppWidgetManager mgr = AppWidgetManager.getInstance(c);
        for (Class<?> cls : list) {
            try {
                int[] ids = mgr.getAppWidgetIds(new ComponentName(c, cls));
                if (ids != null && ids.length > 0) {
                    any = true;
                    ((AppWidgetProvider) cls.getDeclaredConstructor().newInstance()).onUpdate(c, mgr, ids);
                }
            } catch (Exception ignored) {
                // satu widget gagal tidak boleh menghentikan yang lain
            }
        }
        return any;
    }
}
