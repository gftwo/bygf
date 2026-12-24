package com.gftwo.bygf;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.text.DateFormatSymbols;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/**
 * Jam + kalender, latar hitam. Jam dan tanggal besar memakai TextClock sehingga berjalan sendiri tiap menit;
 * kalender (lingkaran di tanggal hari ini) dan ikon baterai digambar ulang oleh WidgetTick.
 */
public class ClockWidget extends AppWidgetProvider {
    private static final int[] CIRCLES = {12, 14, 16, 18, 20, 22};

    @Override
    public void onUpdate(Context c, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) {
            RemoteViews rv;
            try {
                rv = build(c, ArtWidget.sizeDp(c, mgr, id));
            } catch (Throwable t) {
                rv = new RemoteViews(c.getPackageName(), R.layout.widget_clock);
            }
            rv.setOnClickPendingIntent(R.id.w_root, BaseWidget.openApp(c, "beranda"));
            mgr.updateAppWidget(id, rv);
        }
        WidgetTick.schedule(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager mgr, int id, Bundle opts) {
        onUpdate(c, mgr, new int[] {id});
    }

    @Override
    public void onEnabled(Context c) {
        WidgetTick.schedule(c);
    }

    private static int vid(Context c, String name) {
        return c.getResources().getIdentifier(name, "id", c.getPackageName());
    }

    private static float clamp(float v, float lo, float hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static RemoteViews build(Context c, float[] sz) {
        float wDp = sz[0];
        float hDp = sz[1];
        float d = c.getResources().getDisplayMetrics().density;
        Locale loc = Locale.getDefault();
        RemoteViews rv = new RemoteViews(c.getPackageName(), R.layout.widget_clock);

        Calendar now = Calendar.getInstance();
        int today = now.get(Calendar.DAY_OF_MONTH);
        Calendar first = (Calendar) now.clone();
        first.set(Calendar.DAY_OF_MONTH, 1);
        int offset = first.get(Calendar.DAY_OF_WEEK) - 1;            // Minggu = 0
        int dim = now.getActualMaximum(Calendar.DAY_OF_MONTH);
        int rows = (offset + dim + 6) / 7;                            // 4..6 baris minggu

        // ukuran teks mengikuti ukuran widget
        float availH = hDp - 20f;
        float rowH = availH / (rows + 2.35f);
        float colW = (wDp * 0.56f - 22f) / 7f;
        float cell = clamp(Math.min(rowH * 0.62f, colW * 0.5f), 7f, 14f);
        float rightW = wDp * 0.56f - 22f;
        float title = clamp(Math.min(cell * 1.45f, rightW / 5.6f), 9f, 20f);
        float timeSp = clamp(Math.min(hDp * 0.36f, (wDp * 0.44f - 12f) / 2.65f), 20f, 56f);
        float dateSp = clamp(timeSp * 0.36f, 10f, 18f);
        rv.setTextViewTextSize(R.id.w_time, TypedValue.COMPLEX_UNIT_SP, timeSp);
        rv.setTextViewTextSize(R.id.w_date, TypedValue.COMPLEX_UNIT_SP, dateSp);
        rv.setTextViewTextSize(R.id.w_month, TypedValue.COMPLEX_UNIT_SP, title);
        rv.setTextViewText(R.id.w_month, new SimpleDateFormat("LLLL", loc).format(now.getTime()).toUpperCase(loc));

        // lingkaran tanggal hari ini: ukuran terbesar yang muat di sel
        int cd = CIRCLES[0];
        float fit = Math.min(rowH, colW * 0.95f);
        for (int s : CIRCLES) if (s <= fit) cd = s;
        int circleRes = circleRes(cd);

        String[] wd = new DateFormatSymbols(loc).getShortWeekdays();     // indeks 1 = Minggu
        for (int i = 0; i < 7; i++) {
            int id = vid(c, "w_ch" + i);
            String s = wd[i + 1] == null || wd[i + 1].length() == 0 ? "" : wd[i + 1].substring(0, 1).toUpperCase(loc);
            rv.setTextViewText(id, s);
            rv.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, cell);
        }
        for (int r = 0; r < 6; r++) {
            rv.setViewVisibility(vid(c, "w_cr" + r), r < rows ? View.VISIBLE : View.GONE);
        }
        for (int i = 0; i < 42; i++) {
            int id = vid(c, "w_cd" + i);
            int day = i - offset + 1;
            boolean in = day >= 1 && day <= dim;
            rv.setTextViewText(id, in ? String.valueOf(day) : "");
            rv.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, cell);
            boolean isToday = in && day == today;
            rv.setTextColor(id, isToday ? Color.BLACK : Color.WHITE);
            rv.setInt(id, "setBackgroundResource", isToday ? circleRes : 0);
        }

        rv.setImageViewBitmap(R.id.w_batt, battery(d, batteryPercent(c)));
        rv.setContentDescription(R.id.w_batt, "Baterai " + batteryPercent(c) + " persen");
        return rv;
    }

    private static int circleRes(int dp) {
        switch (dp) {
            case 14: return R.drawable.wcirc_t14;
            case 16: return R.drawable.wcirc_t16;
            case 18: return R.drawable.wcirc_t18;
            case 20: return R.drawable.wcirc_t20;
            case 22: return R.drawable.wcirc_t22;
            default: return R.drawable.wcirc_t12;
        }
    }

    private static int batteryPercent(Context c) {
        try {
            Intent b = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (b == null) return 100;
            int level = b.getIntExtra("level", -1);
            int scale = b.getIntExtra("scale", 100);
            if (level < 0 || scale <= 0) return 100;
            return Math.max(0, Math.min(100, level * 100 / scale));
        } catch (Exception e) {
            return 100;
        }
    }

    /** Ikon baterai putih (garis tepi membulat + kepala), isinya sesuai persen; merah bila 15% atau kurang. */
    static Bitmap battery(float d, int pct) {
        int w = Math.round(36f * d);
        int h = Math.round(18f * d);
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float sw = 1.8f * d;
        float bodyR = w - 2.6f * d - 1f * d;
        p.setColor(Color.WHITE);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(sw);
        cv.drawRoundRect(new RectF(sw / 2f, sw / 2f, bodyR - sw / 2f, h - sw / 2f), 4f * d, 4f * d, p);
        p.setStyle(Paint.Style.FILL);
        cv.drawRoundRect(new RectF(bodyR, h * 0.32f, w - 0.5f * d, h * 0.68f), 1.2f * d, 1.2f * d, p);
        float pad = sw + 1.4f * d;
        RectF in = new RectF(pad, pad, bodyR - pad, h - pad);
        in.right = in.left + in.width() * Math.max(0.06f, pct / 100f);
        p.setColor(pct <= 15 ? 0xFFFF5A5A : Color.WHITE);
        cv.drawRoundRect(in, 2.4f * d, 2.4f * d, p);
        return b;
    }
}
