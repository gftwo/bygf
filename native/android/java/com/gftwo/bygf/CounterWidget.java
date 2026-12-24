package com.gftwo.bygf;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.Typeface;

/**
 * Widget "Being together": judul, tanggal hari ini, dan angka besar hari ke-N tahun ini.
 * Kacamata, kaset, dan langit memakai tata letak yang sama; beda foto, font, dan warna.
 */
public abstract class CounterWidget extends ArtWidget {
    protected abstract int artRes();
    protected abstract String textFont();
    protected abstract String numFont();
    protected abstract int ink();
    /** Warna kontur teks; 0 = tanpa kontur. */
    protected int outline() { return 0; }
    /** Bayangan lembut + peredam kecerahan di sisi kiri (untuk foto terang). */
    protected boolean soften() { return false; }
    /** Pengali ukuran teks judul/tanggal (font lebar perlu lebih kecil). */
    protected float textK() { return 1f; }

    @Override
    protected String label() {
        return "Being together, " + dateEn() + ", " + dayOfYear() + " days";
    }

    @Override
    protected void draw(Context c, Canvas cv, int w, int h) {
        cover(c, cv, artRes(), w, h);
        if (soften()) {
            Paint sc = new Paint();
            sc.setShader(new LinearGradient(0, 0, w * 0.75f, 0, 0x59000000, 0x00000000, Shader.TileMode.CLAMP));
            cv.drawRect(0, 0, w, h, sc);
        }
        Typeface tt = font(c, textFont(), Typeface.MONOSPACE);
        Typeface tn = font(c, numFont(), Typeface.MONOSPACE);
        float x = 0.05f * w;
        float maxW = 0.58f * w;
        float stroke = Math.max(2f, 0.022f * h);

        Paint p1 = paint(tt, 0.115f * h * textK(), ink());
        Paint p2 = paint(tt, 0.115f * h * textK(), ink());
        Paint pn = paint(tn, 0.34f * h, ink());
        Paint pd = paint(tt, 0.125f * h * textK(), ink());
        if (soften()) {
            int sh = 0x66000000;
            p1.setShadowLayer(0.02f * h, 0, 0.01f * h, sh);
            p2.setShadowLayer(0.02f * h, 0, 0.01f * h, sh);
            pn.setShadowLayer(0.03f * h, 0, 0.015f * h, sh);
            pd.setShadowLayer(0.02f * h, 0, 0.01f * h, sh);
        }
        String l1 = "Being together";
        String l2 = dateEn();
        String num = String.valueOf(dayOfYear());
        String days = "days";

        fit(p1, l1, maxW);
        fit(p2, l2, maxW);
        float gap = 0.03f * w;
        float nw = pn.measureText(num);
        float dw = pd.measureText(days);
        if (nw + gap + dw > maxW) {
            float k = maxW / (nw + gap + dw);
            pn.setTextSize(pn.getTextSize() * k);
            pd.setTextSize(pd.getTextSize() * k);
            nw = pn.measureText(num);
        }
        if (outline() != 0) {
            outlined(cv, l1, x, 0.21f * h, p1, outline(), stroke);
            outlined(cv, l2, x, 0.335f * h, p2, outline(), stroke);
            outlined(cv, num, x, 0.90f * h, pn, outline(), stroke * 1.6f);
            outlined(cv, days, x + nw + gap, 0.90f * h, pd, outline(), stroke);
        } else {
            cv.drawText(l1, x, 0.21f * h, p1);
            cv.drawText(l2, x, 0.335f * h, p2);
            cv.drawText(num, x, 0.90f * h, pn);
            cv.drawText(days, x + nw + gap, 0.90f * h, pd);
        }
    }
}
