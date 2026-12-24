package com.gftwo.bygf;

/** Being together, kaset: foto hitam putih, teks putih berkontur hitam (terbaca di atas roda hitam maupun bagian terang). */
public class CassetteWidget extends CounterWidget {
    @Override protected int artRes() { return R.drawable.art_cassette; }
    @Override protected String textFont() { return "courierprime_bold.ttf"; }
    @Override protected String numFont() { return "vt323.ttf"; }
    @Override protected int ink() { return 0xFFFFFFFF; }
    @Override protected int outline() { return 0xFF000000; }
    @Override protected float textK() { return 0.9f; }
}
