/* ==========================================================================
   BANNER BERANDA BULANAN — tiap bulan (Januari sampai Desember) punya warna, animasi, dan kalimat sendiri.
   Murni tampilan: tidak menyimpan data kecuali satu saklar `settings.hideBanner` (Pengaturan > Tampilan).
   Animasi memakai CSS saja (lihat css/modules.css, bagian .bnr), otomatis diam bila "kurangi gerakan" aktif.
   ========================================================================== */
(function () {
    'use strict';
    const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    // fx: jenis partikel. colors: warna partikel bergantian. fg: warna teks (sudah diuji kontras terhadap kedua warna gradien).
    const THEMES = [
        { g: ['#0b1f3a', '#1e5a8a'], fg: '#ffffff', fx: 'star', colors: ['#ffd76a', '#ffffff'], title: 'Lembar baru', line: 'Tulis satu target kecil untuk minggu ini.' },
        { g: ['#7a1a42', '#b02f60'], fg: '#ffffff', fx: 'heart', colors: ['#ffc2d6', '#ff8fb3'], title: 'Bulan kasih sayang', line: 'Sisihkan waktu untuk orang yang kamu sayang.' },
        { g: ['#14532d', '#2f7d4f'], fg: '#ffffff', fx: 'petal', colors: ['#ffd1e3', '#ffffff', '#c8f0d4'], title: 'Tumbuh pelan-pelan', line: 'Pelan juga tetap tumbuh. Lanjutkan kebiasaanmu.' },
        { g: ['#243b55', '#4a6785'], fg: '#ffffff', fx: 'rain', colors: ['#bcd4ee'], title: 'Hujan bulan April', line: 'Hujan pun bisa dijadwalkan. Cek rencanamu hari ini.' },
        { g: ['#fff3b0', '#c8e6a0'], fg: '#1f3d12', fx: 'petal', colors: ['#f59e0b', '#ffffff', '#84cc16'], title: 'Mei yang cerah', line: 'Waktu yang pas untuk merapikan catatan.' },
        { g: ['#fcd34d', '#fb923c'], fg: '#3b1a05', fx: 'star', colors: ['#ffffff', '#fff3b0'], title: 'Setengah tahun lewat', line: 'Lihat lagi target yang kamu tulis di Januari.' },
        { g: ['#1e1b4b', '#4338ca'], fg: '#ffffff', fx: 'star', colors: ['#ffffff', '#c7d2fe'], title: 'Masa libur semester', line: 'Atur ulang jadwal dan tugasmu sebelum kuliah mulai lagi.' },
        { g: ['#7f1d1d', '#c81e1e'], fg: '#ffffff', fx: 'confetti', colors: ['#ffffff', '#ffe4e4', '#ffb4b4'], title: 'Dirgahayu Indonesia', line: 'Merah putih di bulan Agustus.' },
        { g: ['#78350f', '#b45309'], fg: '#ffffff', fx: 'leaf', colors: ['#fcd34d', '#fb923c', '#fde68a'], title: 'Semester baru', line: 'Perbarui jadwal kuliahmu supaya tidak ada yang terlewat.' },
        { g: ['#3b1d5a', '#9a3412'], fg: '#ffffff', fx: 'leaf', colors: ['#fb923c', '#fbbf24', '#f87171'], title: 'Tiga bulan terakhir', line: 'Waktu yang baik untuk merapikan keuanganmu.' },
        { g: ['#1e293b', '#52627a'], fg: '#ffffff', fx: 'rain', colors: ['#cbd5e1'], title: 'Musim hujan', line: 'Siapkan payung, dan siapkan catatan akhir tahunmu.' },
        { g: ['#0f3d2e', '#14573f'], fg: '#ffffff', fx: 'snow', colors: ['#ffffff', '#ffe4e4'], title: 'Tutup tahun', line: 'Lihat Wrapped dan rekap keuanganmu.' }
    ];
    const COUNT = 16;

    // Pseudo-acak yang tetap untuk bulan yang sama, supaya render ulang Beranda tidak membuat posisi partikel lompat.
    const rnd = seed => { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

    const settings = () => (window.App && App.State && App.State.settings) || {};
    const enabled = () => !settings().hideBanner;
    function set(on) {
        const s = settings(); if (!window.App || !App.State) return;
        s.hideBanner = !on;
        try { App.DB.save(); } catch (e) { /* simpan gagal ditangani DB layer */ }
        if (window.AppModules && AppModules.api) { const h = document.getElementById('view-home-today'); if (h && h.classList.contains('active') && AppModules.has('home')) AppModules.get('home').refresh(); }
    }

    function dayOfYear(d) { return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 86400000); }

    function html(forceMonth, forceDate) {
        const cb = document.getElementById('setBanner'); if (cb && forceMonth == null) cb.checked = enabled();
        if (forceMonth == null && !enabled()) return '';
        const d = forceDate || new Date(), m = forceMonth == null ? d.getMonth() : forceMonth, th = THEMES[m];
        const yearDays = (new Date(d.getFullYear(), 11, 31) - new Date(d.getFullYear(), 0, 0)) / 86400000;
        const monthLeft = new Date(d.getFullYear(), m + 1, 0).getDate() - d.getDate();
        const r = rnd(m + 3);
        let parts = '';
        for (let i = 0; i < COUNT; i++) {
            const sc = (0.6 + r() * 0.9).toFixed(2);
            parts += `<i class="bp bp-${th.fx}" style="--x:${(r() * 100).toFixed(1)}%;--y:${(r() * 90).toFixed(1)}%;--sc:${sc};--dur:${(th.fx === 'rain' ? 1.4 + r() * 1.2 : 7 + r() * 8).toFixed(1)}s;--dl:-${(r() * 12).toFixed(1)}s;--c:${th.colors[i % th.colors.length]};--sway:${(r() * 40 - 20).toFixed(0)}px"></i>`;
        }
        return `<section class="bnr" style="--g1:${th.g[0]};--g2:${th.g[1]};--fg:${th.fg}" aria-label="Banner bulan ${MONTHS[m]}">
            <div class="bnr-fx" aria-hidden="true">${parts}</div>
            <div class="bnr-num" aria-hidden="true">${String(m + 1).padStart(2, '0')}</div>
            <div class="bnr-body">
                <small class="bnr-kicker"><span data-bylogo="18"></span>${MONTHS[m]} ${d.getFullYear()} · hari ke-${dayOfYear(d)} dari ${yearDays}${forceMonth == null ? ` · sisa ${monthLeft} hari bulan ini` : ''}</small>
                <h2 class="bnr-title">${th.title}</h2>
                <p class="bnr-line">${th.line}</p>
            </div>
        </section>`;
    }

    window.BYBanner = { html, set, enabled, THEMES, MONTHS };
})();
