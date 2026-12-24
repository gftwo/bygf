package com.gftwo.bygf;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Saldo total + kotak per sub saldo + cash, dengan tombol sembunyikan (disimpan di perangkat, tidak lewat aplikasi). */
public class BalanceWidget extends BaseWidget {
    static final String ACTION_TOGGLE = "com.gftwo.bygf.TOGGLE_BALANCE";

    private static final int[] ROWS = {R.id.w_br1, R.id.w_br2, R.id.w_br3};
    private static final int[] CHIP = {R.id.w_bc1, R.id.w_bc2, R.id.w_bc3, R.id.w_bc4, R.id.w_bc5, R.id.w_bc6};
    private static final int[] NAME = {R.id.w_bc1_n, R.id.w_bc2_n, R.id.w_bc3_n, R.id.w_bc4_n, R.id.w_bc5_n, R.id.w_bc6_n};
    private static final int[] VAL = {R.id.w_bc1_v, R.id.w_bc2_v, R.id.w_bc3_v, R.id.w_bc4_v, R.id.w_bc5_v, R.id.w_bc6_v};

    @Override protected int layoutId() { return R.layout.widget_balance; }
    @Override protected int bgRes() { return R.drawable.wbg_bal; }
    @Override protected String deco() { return "💰"; }
    @Override protected String route() { return "saldo"; }
    @Override protected void style(RemoteViews rv) { /* warna sudah di layout */ }

    private static String rp(long v) {
        return "Rp " + num(v);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        if (intent != null && ACTION_TOGGLE.equals(intent.getAction())) {
            BygfWidgets.toggleBalanceHidden(c);
            BygfWidgets.updateAll(c);   // widget "Hari ini" ikut menyembunyikan angka
            return;
        }
        super.onReceive(c, intent);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager mgr, int id, android.os.Bundle opts) {
        onUpdate(c, mgr, new int[] {id});
    }

    @Override
    protected void bind(Context c, RemoteViews rv, JSONObject d, boolean has) {
        boolean hide = BygfWidgets.isBalanceHidden(c);
        Intent t = new Intent(c, BalanceWidget.class);
        t.setAction(ACTION_TOGGLE);
        rv.setOnClickPendingIntent(R.id.w_eye, PendingIntent.getBroadcast(c, 7, t, flags()));
        rv.setTextViewText(R.id.w_eye, hide ? "🙈" : "👁");
        for (int r : ROWS) rv.setViewVisibility(r, View.GONE);
        if (!has) {
            rv.setTextViewText(R.id.w_amount, "—");
            rv.setTextViewText(R.id.w_sub, d != null ? "Masuk ke akunmu di aplikasi BYgf." : "Buka BYgf sekali supaya widget terisi.");
            return;
        }
        JSONObject b = d.optJSONObject("balance");
        long total = b == null ? 0 : b.optLong("total", 0), cash = b == null ? 0 : b.optLong("cash", 0), saldo = b == null ? 0 : b.optLong("saldo", 0);
        rv.setTextViewText(R.id.w_amount, hide ? "Rp ••••••" : rp(total));

        // kotak yang muat: tinggi dikurangi padding, judul, angka, dan baris keterangan
        int rows = heightDp > 0 ? Math.max(0, Math.min(3, (heightDp - 100) / 30)) : 3;
        List<String[]> chips = new ArrayList<>();   // {nama, nilai}
        JSONArray subs = b == null ? null : b.optJSONArray("subs");
        int ns = subs == null ? 0 : subs.length();
        if (ns > 5) {
            for (int i = 0; i < 4; i++) chips.add(new String[] {subs.optJSONObject(i).optString("n", ""), num(subs.optJSONObject(i).optLong("v", 0))});
            long rest = 0;
            for (int i = 4; i < ns; i++) rest += subs.optJSONObject(i).optLong("v", 0);
            chips.add(new String[] {"Lainnya", num(rest)});
        } else {
            for (int i = 0; i < ns; i++) {
                JSONObject o = subs.optJSONObject(i);
                if (o != null) chips.add(new String[] {o.optString("n", ""), num(o.optLong("v", 0))});
            }
        }
        chips.add(new String[] {"💵 Cash", num(cash)});
        int cap = rows * 2;
        if (chips.size() > cap && cap > 0) {   // cash tetap tampil; sub saldo terkecil yang dikorbankan
            List<String[]> cut = new ArrayList<>(chips.subList(0, cap - 1));
            cut.add(chips.get(chips.size() - 1));
            chips = cut;
        }
        if (rows == 0) {
            rv.setTextViewText(R.id.w_sub, hide ? "Ketuk 🙈 untuk menampilkan" : "Cash " + rp(cash) + "  ·  Saldo " + rp(saldo));
            return;
        }
        rv.setTextViewText(R.id.w_sub, hide ? "Ketuk 🙈 untuk menampilkan" : "Total cash + saldo");
        for (int i = 0; i < CHIP.length; i++) {
            boolean on = i < chips.size();
            if (i % 2 == 0) rv.setViewVisibility(ROWS[i / 2], on ? View.VISIBLE : View.GONE);
            rv.setViewVisibility(CHIP[i], on ? View.VISIBLE : View.INVISIBLE);
            if (on) {
                rv.setTextViewText(NAME[i], chips.get(i)[0]);
                rv.setTextViewText(VAL[i], hide ? "••••" : chips.get(i)[1]);
            }
        }
    }
}
