package com.gftwo.bygf;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;

/**
 * Dasar widget bergambar (kacamata, kaset, langit, precious).
 * Seluruh widget digambar sebagai satu gambar seukuran widget: latar foto + teks dengan font sendiri.
 * Teks diambil dari jam HP saat digambar, jadi tanggal dan angka hari berganti sendiri
 * (WidgetTick menggambar ulang tiap tengah malam dan paling lama tiap 15 menit).
 */
public abstract class ArtWidget extends AppWidgetProvider {
    private static final HashMap<String, Typeface> FONTS = new HashMap<>();

    /** Gambar seluruh isi widget ke kanvas berukuran w x h piksel. */
    protected abstract void draw(Context c, Canvas cv, int w, int h);

    /** Keterangan untuk pembaca layar. */
    protected abstract String label();

    @Override
    public void onUpdate(Context c, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) {
            RemoteViews rv = new RemoteViews(c.getPackageName(), R.layout.widget_art);
            try {
                Bitmap b = render(c, sizeDp(c, mgr, id));
                if (b != null) rv.setImageViewBitmap(R.id.w_art, b);
            } catch (Throwable t) {
                // gagal menggambar (mis. memori): biarkan gambar sebelumnya, jangan merusak widget lain
            }
            rv.setContentDescription(R.id.w_art, label());
            rv.setOnClickPendingIntent(R.id.w_root, BaseWidget.openApp(c, "beranda"));
            mgr.updateAppWidget(id, rv);
        }
        WidgetTick.schedule(c);
    }

    /** Ukuran diubah atau layar diputar: gambar ulang sesuai ukuran baru. */
    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager mgr, int id, Bundle opts) {
        onUpdate(c, mgr, new int[] {id});
    }

    @Override
    public void onEnabled(Context c) {
        WidgetTick.schedule(c);
    }

    /** Lebar dan tinggi widget (dp) pada orientasi layar saat ini; bila tidak diketahui dipakai ukuran 4x2. */
    static float[] sizeDp(Context c, AppWidgetManager mgr, int id) {
        Bundle o = mgr.getAppWidgetOptions(id);
        boolean land = c.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
        float w = o == null ? 0 : o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        float h = o == null ? 0 : o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return new float[] {w > 0 ? w : 250f, h > 0 ? h : 120f};
    }

    private Bitmap render(Context c, float[] dp) {
        float d = c.getResources().getDisplayMetrics().density;
        float scale = Math.min(1f, Math.min(1000f / (dp[0] * d), 600f / (dp[1] * d)));   // batasi memori
        int w = Math.max(60, Math.round(dp[0] * d * scale));
        int h = Math.max(40, Math.round(dp[1] * d * scale));
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        draw(c, cv, w, h);
        // sudut membulat (22dp, sama dengan widget lain), tepi halus
        float r = 22f * d * scale;
        Path p = new Path();
        p.addRoundRect(new RectF(0, 0, w, h), r, r, Path.Direction.CW);
        p.setFillType(Path.FillType.INVERSE_EVEN_ODD);
        Paint clear = new Paint(Paint.ANTI_ALIAS_FLAG);
        clear.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.CLEAR));
        cv.drawPath(p, clear);
        return b;
    }

    /* ---------- alat gambar ---------- */

    protected static Typeface font(Context c, String file, Typeface fallback) {
        synchronized (FONTS) {
            Typeface t = FONTS.get(file);
            if (t == null) {
                try {
                    t = Typeface.createFromAsset(c.getAssets(), "fonts/" + file);
                } catch (Throwable e) {
                    t = fallback;
                }
                FONTS.put(file, t);
            }
            return t;
        }
    }

    protected static Paint paint(Typeface tf, float size, int color) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(tf);
        p.setTextSize(size);
        p.setColor(color);
        return p;
    }

    /** Kecilkan teks bila lebih lebar dari maxW; kembalikan lebar akhirnya. */
    protected static float fit(Paint p, String s, float maxW) {
        float w = p.measureText(s);
        if (w > maxW && w > 0) p.setTextSize(p.getTextSize() * maxW / w);
        return p.measureText(s);
    }

    /** Teks berkontur (agar terbaca di atas foto yang terang maupun gelap). */
    protected static void outlined(Canvas cv, String s, float x, float y, Paint fill, int strokeColor, float strokeW) {
        Paint st = new Paint(fill);
        st.setStyle(Paint.Style.STROKE);
        st.setStrokeWidth(strokeW);
        st.setStrokeJoin(Paint.Join.ROUND);
        st.setColor(strokeColor);
        st.clearShadowLayer();
        cv.drawText(s, x, y, st);
        cv.drawText(s, x, y, fill);
    }

    /** Gambar latar memenuhi kanvas (dipotong di tepi, tanpa gepeng). */
    protected static void cover(Context c, Canvas cv, int res, int w, int h) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        Bitmap b = BitmapFactory.decodeResource(c.getResources(), res, o);
        if (b == null) return;
        float sc = Math.max(w / (float) b.getWidth(), h / (float) b.getHeight());
        float sw = w / sc;
        float sh = h / sc;
        int sx = Math.max(0, (int) ((b.getWidth() - sw) / 2f));
        int sy = Math.max(0, (int) ((b.getHeight() - sh) / 2f));
        Rect src = new Rect(sx, sy, Math.min(b.getWidth(), (int) (sx + sw + 0.5f)), Math.min(b.getHeight(), (int) (sy + sh + 0.5f)));
        cv.drawBitmap(b, src, new RectF(0, 0, w, h), new Paint(Paint.FILTER_BITMAP_FLAG));
        b.recycle();
    }

    /* ---------- tanggal ---------- */

    /** Contoh: Wed, Dec 23, 2026 */
    protected static String dateEn() {
        return new SimpleDateFormat("EEE, MMM d, yyyy", Locale.ENGLISH).format(new Date());
    }

    /** Hari ke berapa di tahun ini (1 Januari = 1). */
    protected static int dayOfYear() {
        return Calendar.getInstance().get(Calendar.DAY_OF_YEAR);
    }

    /** Nomor hari sejak 1970 menurut zona waktu HP; berganti tepat tengah malam lokal. */
    protected static long epochDay() {
        Calendar cal = Calendar.getInstance();
        return (cal.getTimeInMillis() + cal.getTimeZone().getOffset(cal.getTimeInMillis())) / 86400000L;
    }
}
