package com.gftwo.bygf;

/** Being together, kacamata: latar abu terang, font piksel abu tua. */
public class GlassesWidget extends CounterWidget {
    @Override protected int artRes() { return R.drawable.art_glasses; }
    @Override protected String textFont() { return "vt323.ttf"; }
    @Override protected String numFont() { return "vt323.ttf"; }
    @Override protected int ink() { return 0xFF4A4A4A; }
}
