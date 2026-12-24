package com.gftwo.bygf;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.StrikethroughSpan;
import android.text.style.StyleSpan;
import android.graphics.Typeface;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Widget gabungan "Hari ini": total saldo + sub saldo + cash, kuliah hari ini, tugas hari ini.
 * Kotak di kuliah = hadir, kotak di tugas = selesai. Ceklis langsung tampil di widget dan disimpan di HP;
 * data aplikasi (dan Firebase) baru diubah saat BYgf dibuka (lihat BygfWidgets.toggleItem / takeActions).
 */
public class TodayWidget extends BaseWidget {
    static final String ACTION_CHECK = "com.gftwo.bygf.TODAY_CHECK";
    static final String ACTION_EYE = "com.gftwo.bygf.TODAY_EYE";

    private static final int[] S_ROW = {R.id.w_sr1, R.id.w_sr2};
    private static final int[] S_CHIP = {R.id.w_sc1, R.id.w_sc2, R.id.w_sc3, R.id.w_sc4};
    private static final int[] S_NAME = {R.id.w_sc1_n, R.id.w_sc2_n, R.id.w_sc3_n, R.id.w_sc4_n};
    private static final int[] S_VAL = {R.id.w_sc1_v, R.id.w_sc2_v, R.id.w_sc3_v, R.id.w_sc4_v};
    private static final int[] K_ROW = {R.id.w_kr1, R.id.w_kr2, R.id.w_kr3};
    private static final int[] K_BOX = {R.id.w_kb1, R.id.w_kb2, R.id.w_kb3};
    private static final int[] K_TXT = {R.id.w_kt1, R.id.w_kt2, R.id.w_kt3};
    private static final int[] T_ROW = {R.id.w_tr1, R.id.w_tr2, R.id.w_tr3, R.id.w_tr4};
    private static final int[] T_BOX = {R.id.w_tb1, R.id.w_tb2, R.id.w_tb3, R.id.w_tb4};
    private static final int[] T_TXT = {R.id.w_tt1, R.id.w_tt2, R.id.w_tt3, R.id.w_tt4};

    // perkiraan tinggi (dp) untuk membagi ruang
    private static final int RESERVED = 81;   // padding + judul + baris bawah
    private static final int SALDO_BASE = 100;
    private static final int SEC_HEAD = 38;
    private static final int ROW_H = 36;
    private static final int NONE_H = 24;
    private static final int CHIP_ROW_H = 30;

    @Override protected int layoutId() { return R.layout.widget_today; }
    @Override protected int bgRes() { return R.drawable.wbg_today; }
    @Override protected String deco() { return "📅"; }
    @Override protected String route() { return "tugas"; }
    @Override protected void style(RemoteViews rv) { /* warna sudah di layout */ }

    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION_CHECK.equals(a)) {
            handleCheck(c, intent);
            BygfWidgets.updateAll(c);
            return;
        }
        if (ACTION_EYE.equals(a)) {
            BygfWidgets.toggleBalanceHidden(c);
            BygfWidgets.updateAll(c);
            return;
        }
        super.onReceive(c, intent);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager mgr, int id, android.os.Bundle opts) {
        onUpdate(c, mgr, new int[] {id});
    }

    /* ---------- ketukan kotak ---------- */
    private static void handleCheck(Context c, Intent in) {
        String key = in.getStringExtra("key");
        if (key == null || key.length() == 0) return;
        String kind = in.getStringExtra("k"), src = in.getStringExtra("s"), id = in.getStringExtra("i"), date = in.getStringExtra("d");
        JSONObject d = BygfWidgets.load(c);
        BygfWidgets.toggleItem(c, key, kind == null ? "" : kind, src == null ? "" : src, id == null ? "" : id, date == null ? "" : date,
            baseDone(d, kind, src, id, date));
    }

    private static boolean baseDone(JSONObject d, String kind, String src, String id, String date) {
        JSONObject board = d == null ? null : d.optJSONObject("board");
        if (board == null || id == null) return false;
        if ("c".equals(kind)) {
            JSONArray cl = board.optJSONArray("cl");
            for (int i = 0; cl != null && i < cl.length(); i++) {
                JSONObject o = cl.optJSONObject(i);
                if (o != null && id.equals(o.optString("i")) && (date == null || date.equals(o.optString("d")))) return o.optInt("st", 0) == 1;
            }
        } else {
            JSONArray tk = board.optJSONArray("tk");
            for (int i = 0; tk != null && i < tk.length(); i++) {
                JSONObject o = tk.optJSONObject(i);
                if (o != null && id.equals(o.optString("i")) && (src == null || src.equals(o.optString("s")))) return o.optBoolean("done", false);
            }
        }
        return false;
    }

    private static PendingIntent checkIntent(Context c, String key, String kind, String src, String id, String date) {
        Intent i = new Intent(c, TodayWidget.class);
        i.setAction(ACTION_CHECK);
        i.setData(Uri.parse("bygf://check/" + Uri.encode(key)));   // membedakan PendingIntent tiap butir
        i.putExtra("key", key);
        i.putExtra("k", kind);
        i.putExtra("s", src);
        i.putExtra("i", id);
        i.putExtra("d", date);
        return PendingIntent.getBroadcast(c, key.hashCode(), i, flags());
    }

    /* ---------- gambar ---------- */
    private static int len(JSONArray a) { return a == null ? 0 : a.length(); }

    @Override
    protected void bind(Context c, RemoteViews rv, JSONObject d, boolean has) {
        boolean hide = BygfWidgets.isBalanceHidden(c);
        Intent eye = new Intent(c, TodayWidget.class);
        eye.setAction(ACTION_EYE);
        rv.setOnClickPendingIntent(R.id.w_eye, PendingIntent.getBroadcast(c, 31, eye, flags()));
        rv.setTextViewText(R.id.w_eye, hide ? "🙈" : "👁");
        rv.setTextViewText(R.id.w_date, new SimpleDateFormat("EEEE, d MMMM yyyy", new Locale("id", "ID")).format(new Date()));
        rv.setOnClickPendingIntent(R.id.w_s_sec, openApp(c, "saldo"));

        JSONObject b = has ? d.optJSONObject("balance") : null;
        JSONObject board = has ? d.optJSONObject("board") : null;
        boolean fresh = has && todayIso().equals(d.optString("today", ""));   // jadwal/tugas hanya berlaku di hari yang sama
        JSONArray tk = (fresh && board != null) ? board.optJSONArray("tk") : null;
        JSONArray cl = (fresh && board != null) ? board.optJSONArray("cl") : null;
        int nK = Math.min(len(cl), 8), nT = Math.min(len(tk), 8);

        // ---- bagi ruang berdasarkan tinggi widget ----
        int rem = (heightDp > 0 ? heightDp : 380) - RESERVED - SALDO_BASE;
        boolean showK = false, showT = false;
        int kRows = 0, tRows = 0, subRows = 0;
        int needK = SEC_HEAD + (nK > 0 ? ROW_H : NONE_H);
        if (rem >= needK) { showK = true; kRows = nK > 0 ? 1 : 0; rem -= needK; }
        int needT = SEC_HEAD + (nT > 0 ? ROW_H : NONE_H);
        if (rem >= needT) { showT = true; tRows = nT > 0 ? 1 : 0; rem -= needT; }

        // ---- saldo ----
        long saldo = b == null ? 0 : b.optLong("saldo", 0), cash = b == null ? 0 : b.optLong("cash", 0);
        rv.setTextViewText(R.id.w_s_amt, !has ? "—" : (hide ? "Rp ••••••" : "Rp " + num(saldo)));
        rv.setTextViewText(R.id.w_s_cash_v, !has ? "—" : (hide ? "Rp ••••" : "Rp " + num(cash)));
        List<String[]> chips = new ArrayList<>();
        JSONArray subs = b == null ? null : b.optJSONArray("subs");
        int ns = len(subs);
        if (ns > 4) {
            for (int i = 0; i < 3; i++) chips.add(new String[] {subs.optJSONObject(i).optString("n", ""), num(subs.optJSONObject(i).optLong("v", 0))});
            long restSum = 0;
            for (int i = 3; i < ns; i++) restSum += subs.optJSONObject(i).optLong("v", 0);
            chips.add(new String[] {"Lainnya", num(restSum)});
        } else {
            for (int i = 0; i < ns; i++) {
                JSONObject o = subs.optJSONObject(i);
                if (o != null) chips.add(new String[] {o.optString("n", ""), num(o.optLong("v", 0))});
            }
        }
        rv.setTextViewText(R.id.w_s_n, ns > 0 ? ns + " akun" : "");
        for (int r = 1; r <= 2; r++) {
            if (chips.size() >= 2 * r - 1 && rem >= CHIP_ROW_H) { subRows++; rem -= CHIP_ROW_H; }
        }
        for (int i = 0; i < S_CHIP.length; i++) {
            boolean on = (i / 2) < subRows && i < chips.size();
            if (i % 2 == 0) rv.setViewVisibility(S_ROW[i / 2], (i / 2) < subRows ? View.VISIBLE : View.GONE);
            rv.setViewVisibility(S_CHIP[i], on ? View.VISIBLE : View.INVISIBLE);
            if (on) {
                rv.setTextViewText(S_NAME[i], chips.get(i)[0]);
                rv.setTextViewText(S_VAL[i], hide ? "••••" : chips.get(i)[1]);
            }
        }

        // ---- baris tambahan bila masih ada ruang (kuliah dan tugas bergantian) ----
        boolean turnK = true;
        while (rem >= ROW_H) {
            boolean canK = showK && kRows < Math.min(nK, 3), canT = showT && tRows < Math.min(nT, 4);
            if (!canK && !canT) break;
            if ((turnK && canK) || !canT) { kRows++; } else { tRows++; }
            rem -= ROW_H;
            turnK = !turnK;
        }

        String stale = !has ? (d != null ? "Masuk ke akunmu di aplikasi BYgf." : "Buka BYgf sekali supaya widget terisi.") : "Buka BYgf untuk memperbarui jadwal hari ini";
        int doneAll = 0, totalAll = 0;
        int[] kd = fillList(c, rv, "c", cl, nK, showK, kRows, K_ROW, K_BOX, K_TXT, R.id.w_k_sec, R.id.w_k_n, R.id.w_k_none, R.id.w_k_more,
            fresh ? "Tidak ada kuliah hari ini 🎉" : stale, "kuliah");
        int[] td = fillList(c, rv, "t", tk, nT, showT, tRows, T_ROW, T_BOX, T_TXT, R.id.w_t_sec, R.id.w_t_n, R.id.w_t_none, R.id.w_t_more,
            fresh ? "Tidak ada tugas hari ini 🎉" : stale, "tugas");
        doneAll = kd[0] + td[0];
        totalAll = kd[1] + td[1];

        int pend = 0;
        try { pend = new JSONArray(BygfWidgets.pendingActions(c)).length(); } catch (Exception ignored) { /* abaikan */ }
        String foot;
        if (pend > 0) foot = "⏳ " + pend + " ceklis menunggu disimpan ke BYgf";
        else if (totalAll > 0) foot = doneAll + "/" + totalAll + " selesai · ketuk kotak untuk menceklis";
        else foot = has ? "Ketuk bagian mana pun untuk membuka BYgf" : "";
        rv.setTextViewText(R.id.w_foot, foot);
    }

    /**
     * Isi satu daftar (kuliah atau tugas). Mengembalikan {selesai, total} dari SEMUA butir (bukan hanya yang tampil).
     * kind: "c" kuliah (hadir) | "t" tugas (selesai).
     */
    private int[] fillList(Context c, RemoteViews rv, String kind, JSONArray arr, int n, boolean show, int rows,
                           int[] rowIds, int[] boxIds, int[] txtIds, int secId, int countId, int noneId, int moreId,
                           String noneText, String route) {
        int done = 0;
        for (int i = 0; i < n; i++) {
            JSONObject o = arr.optJSONObject(i);
            if (o != null && isDone(c, kind, o)) done++;
        }
        rv.setViewVisibility(secId, show ? View.VISIBLE : View.GONE);
        rv.setTextViewText(countId, n > 0 ? done + "/" + n : "");
        rv.setViewVisibility(noneId, show && n == 0 ? View.VISIBLE : View.GONE);
        rv.setTextViewText(noneId, noneText);
        for (int i = 0; i < rowIds.length; i++) {
            boolean on = show && i < rows && i < n;
            rv.setViewVisibility(rowIds[i], on ? View.VISIBLE : View.GONE);
            if (!on) continue;
            JSONObject o = arr.optJSONObject(i);
            if (o == null) { rv.setViewVisibility(rowIds[i], View.GONE); continue; }
            boolean locked = "c".equals(kind) && o.optInt("st", 0) == 2;   // sudah dicatat sakit/izin/alpa: jangan ditimpa dari widget
            boolean isDone = isDone(c, kind, o);
            rv.setInt(boxIds[i], "setBackgroundResource", locked ? R.drawable.wbx_lock : (isDone ? R.drawable.wbx_on : R.drawable.wbx_off));
            rv.setTextViewText(boxIds[i], locked ? "–" : (isDone ? "✓" : ""));
            rv.setTextViewText(txtIds[i], rowText(kind, o, isDone));
            rv.setTextColor(txtIds[i], isDone ? 0x99FFFFFF : 0xFFFFFFFF);
            rv.setOnClickPendingIntent(txtIds[i], openApp(c, route));
            if (!locked) rv.setOnClickPendingIntent(boxIds[i], checkIntent(c, keyOf(kind, o), kind, o.optString("s", ""), o.optString("i", ""), o.optString("d", "")));
        }
        int hidden = n - (show ? Math.min(rows, n) : 0);
        rv.setViewVisibility(moreId, show && n > 0 && hidden > 0 ? View.VISIBLE : View.GONE);
        rv.setTextViewText(moreId, "+" + hidden + " lagi · ketuk untuk membuka");
        rv.setOnClickPendingIntent(moreId, openApp(c, route));
        return new int[] {done, n};
    }

    private static String keyOf(String kind, JSONObject o) {
        return "c".equals(kind) ? "c:" + o.optString("i") + ":" + o.optString("d") : "t:" + o.optString("s") + ":" + o.optString("i");
    }

    private static boolean isDone(Context c, String kind, JSONObject o) {
        boolean base = "c".equals(kind) ? o.optInt("st", 0) == 1 : o.optBoolean("done", false);
        return BygfWidgets.effectiveDone(c, keyOf(kind, o), base);
    }

    private static CharSequence rowText(String kind, JSONObject o, boolean done) {
        SpannableStringBuilder sb = new SpannableStringBuilder();
        if ("c".equals(kind)) {
            String time = o.optString("s", "");
            if (time.length() > 0) {
                sb.append(time).append("  ");
                sb.setSpan(new StyleSpan(Typeface.BOLD), 0, time.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            }
            sb.append(o.optString("n", ""));
            String room = o.optString("r", "");
            if (room.length() > 0) sb.append(" · ").append(room);
        } else {
            boolean late = o.optBoolean("late", false) && !done;
            sb.append(o.optString("t", ""));
            String m = o.optString("m", ""), h = o.optString("h", "");
            if (m.length() > 0) sb.append(" · ").append(m);
            if (h.length() > 0) sb.append(" · ").append(h);
            if (late) {
                int from = sb.length();
                sb.append(" · terlambat");
                sb.setSpan(new ForegroundColorSpan(0xFFFECACA), from, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                sb.setSpan(new StyleSpan(Typeface.BOLD), from, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            }
        }
        if (done) sb.setSpan(new StrikethroughSpan(), 0, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return sb;
    }
}
