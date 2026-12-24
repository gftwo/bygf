package com.gftwo.bygf;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Precious: foto hati buram + tanggal hari ini, hari ke-N, dan satu dari 7 kalimat motivasi yang berganti tiap hari. */
public class PreciousWidget extends ArtWidget {
    /** Tujuh kalimat; satu per hari, berputar. Mengubah daftar ini cukup edit teksnya. */
    static final String[] QUOTES = {
        "Pelan-pelan juga tidak apa-apa, yang penting kamu tidak berhenti.",
        "Hari ini cukup lakukan satu hal kecil dengan sungguh-sungguh.",
        "Kamu sudah sampai sejauh ini. Itu bukan kebetulan.",
        "Disiplin kecil hari ini adalah kebebasan besar di masa depan.",
        "Tidak perlu sempurna. Mulai saja, dirapikan sambil jalan.",
        "Istirahat itu bagian dari perjalanan, bukan tanda menyerah.",
        "Satu langkah hari ini lebih berarti daripada seribu rencana besok."
    };

    static String quoteToday() {
        return QUOTES[(int) (epochDay() % QUOTES.length)];
    }

    @Override
    protected String label() {
        return "Hari ke-" + dayOfYear() + ". " + quoteToday();
    }

    @Override
    protected void draw(Context c, Canvas cv, int w, int h) {
        cover(c, cv, R.drawable.art_heart, w, h);
        Typeface serif = font(c, "tinos.ttf", Typeface.SERIF);
        float x = 0.055f * w;
        float maxW = 0.55f * w;

        Paint head = paint(serif, 0.125f * h, 0xFF111111);
        fit(head, "Hari ke-" + dayOfYear(), maxW);
        cv.drawText("Hari ke-" + dayOfYear(), x, 0.21f * h, head);

        String date = new SimpleDateFormat("EEEE, d MMMM yyyy", new Locale("id", "ID")).format(new Date());
        Paint sub = paint(serif, 0.07f * h, 0xFF666666);
        fit(sub, date, maxW);
        cv.drawText(date, x, 0.30f * h, sub);

        TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        tp.setTypeface(serif);
        tp.setColor(0xFF222222);
        float size = 0.095f * h;
        float availH = 0.57f * h;
        StaticLayout sl;
        while (true) {
            tp.setTextSize(size);
            sl = new StaticLayout(quoteToday(), tp, (int) maxW, Layout.Alignment.ALIGN_NORMAL, 1.1f, 0f, false);
            if (sl.getHeight() <= availH || size <= 0.045f * h) break;
            size -= 0.003f * h;
        }
        cv.save();
        cv.translate(x, 0.38f * h);
        sl.draw(cv);
        cv.restore();
    }
}
