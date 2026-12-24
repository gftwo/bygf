package com.gftwo.bygf;

/** Being together, langit berawan: teks putih sans-serif dengan bayangan lembut. */
public class CloudWidget extends CounterWidget {
    @Override protected int artRes() { return R.drawable.art_clouds; }
    @Override protected String textFont() { return "montserrat_semibold.ttf"; }
    @Override protected String numFont() { return "montserrat_semibold.ttf"; }
    @Override protected int ink() { return 0xFFFFFFFF; }
    @Override protected boolean soften() { return true; }
    @Override protected float textK() { return 0.95f; }
}
