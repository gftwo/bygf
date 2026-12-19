/* ==========================================================================
   MODUL WRAPPED (Laporan › Wrapped) — kilas balik bulan pilihan / tahunan / semua waktu dari semua fitur, diputar sebagai popup story beranimasi.
   Hanya MEMBACA data (tidak menyimpan apa pun) dan dihitung di perangkat. Brankas tidak pernah dibaca.
   Sumber: transaksi (Keuangan), Daily, Kuliah, Makan, Lemari, Sholat, Jurnal, Notes, Tabungan.
   build(data, period, todayISO) → slide [{ id, icon, kicker, title, big, sub, rows:[[label, nilai]], c:[warna1, warna2], hl:[label, nilai] }]
   Fitur tanpa data di periode itu dilewati. Slide bisa disimpan sebagai gambar PNG.
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'wrapped', VIEW = 'wr-wrapped';
    const { esc, iso, today, addDays, parse, fmtRp } = Mx;
    const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    const isoOk = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
    const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const DOWN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const MOOD = { 1: '😞', 2: '😕', 3: '😐', 4: '🙂', 5: '😄' };
    const PRAYERS = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
    const pad = n => String(n).padStart(2, '0');
    const inR = (d, f, t) => !!d && d >= f && d <= t;
    const cap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
    const clip = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
    const nf = n => new Intl.NumberFormat('id-ID').format(Math.round(n));
    const dayOf = v => { if (!v) return ''; if (isoOk(String(v).slice(0, 10)) && String(v).length === 10) return v; const d = new Date(v); return isNaN(d) ? '' : iso(d); };
    const top = (map, n) => Object.entries(map).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
    const count = (list, fn) => { const m = {}; list.forEach(x => { const k = fn(x); if (k) m[k] = (m[k] || 0) + 1; }); return m; };
    function longestStreak(dates) {   // hari beruntun terpanjang dari daftar tanggal ISO
        const s = [...new Set(dates)].sort(); let best = 0, cur = 0, prev = '';
        s.forEach(d => { cur = prev && addDays(prev, 1) === d ? cur + 1 : 1; best = Math.max(best, cur); prev = d; });
        return best;
    }

    // ---------- periode ----------
    function range(p, first, t0) {
        if (p.type === 'all') return { f: first || t0, t: t0, label: 'Sepanjang Waktu', prev: { f: '0000-00-00', t: '0000-00-00' }, word: 'sepanjang waktu' };
        if (p.type === 'year') return { f: `${p.y}-01-01`, t: `${p.y}-12-31`, label: String(p.y), prev: { f: `${p.y - 1}-01-01`, t: `${p.y - 1}-12-31` }, word: 'tahun ini' };
        const last = new Date(p.y, p.m + 1, 0).getDate(), py = p.m === 0 ? p.y - 1 : p.y, pm = p.m === 0 ? 11 : p.m - 1, plast = new Date(py, pm + 1, 0).getDate();
        return { f: `${p.y}-${pad(p.m + 1)}-01`, t: `${p.y}-${pad(p.m + 1)}-${pad(last)}`, label: `${MONTHS[p.m]} ${p.y}`, prev: { f: `${py}-${pad(pm + 1)}-01`, t: `${py}-${pad(pm + 1)}-${pad(plast)}` }, word: 'bulan ini' };
    }
    function firstDay(d, t0) {   // tanggal pencatatan paling awal dari semua fitur (untuk periode "Semua")
        const c = [];
        arr(d.tx).forEach(x => x && !x.isAdjustment && c.push(dayOf(x.tanggal))); arr(d.tasks).forEach(x => x && c.push(x.date || (x.doneAt ? dayOf(x.doneAt) : '')));
        Object.keys(d.att || {}).forEach(k => c.push(k.slice(k.lastIndexOf('_') + 1))); arr(d.meals).forEach(x => x && c.push(x.date));
        Object.keys((d.ward || {}).log || {}).forEach(k => c.push(k)); Object.keys((d.prayer || {}).days || {}).forEach(k => c.push(k));
        arr(d.journal).forEach(x => x && c.push(x.date)); arr(d.notes).forEach(x => x && !x.trashed && c.push(dayOf(x.created)));
        arr(d.savings && d.savings.pots).forEach(pt => arr(pt.entries).forEach(e => c.push(e.date)));
        const ok = c.filter(x => isoOk(x) && x <= t0).sort(); return ok[0] || t0;
    }

    // ---------- penghitung per fitur (murni) ----------
    function finance(d, R, t0) {
        const tx = arr(d.tx).filter(x => x && !x.isAdjustment), cur = tx.filter(x => inR(x.tanggal, R.f, R.t));
        if (!cur.length) return null;
        const sum = (l, k) => l.reduce((s, x) => s + (Number(x[k]) || 0), 0), masuk = sum(cur, 'pemasukan'), keluar = sum(cur, 'pengeluaran');
        const cats = {}; cur.forEach(x => { const v = Number(x.pengeluaran) || 0; if (v > 0) { const k = cap(x.kategori || 'lainnya'); cats[k] = (cats[k] || 0) + v; } });
        const big = cur.filter(x => Number(x.pengeluaran) > 0).sort((a, b) => b.pengeluaran - a.pengeluaran)[0];
        const prevKeluar = sum(tx.filter(x => inR(x.tanggal, R.prev.f, R.prev.t)), 'pengeluaran');
        const spendDays = new Set(cur.filter(x => Number(x.pengeluaran) > 0).map(x => x.tanggal)), end = R.t < t0 ? R.t : t0;
        const elapsed = end >= R.f ? Math.round((parse(end) - parse(R.f)) / 864e5) + 1 : 0, busy = top(count(cur, x => x.tanggal), 1)[0];
        return { n: cur.length, masuk, keluar, selisih: masuk - keluar, cats: top(cats, 3), keluarTotal: keluar, big, prevKeluar, noSpend: Math.max(0, elapsed - spendDays.size), busy };
    }
    function tasks(d, R) {
        const all = arr(d.tasks), when = t => t.doneAt ? dayOf(t.doneAt) : t.date;
        const done = all.filter(t => t && t.done && inR(when(t), R.f, R.t)), planned = all.filter(t => t && inR(t.date, R.f, R.t));
        if (!done.length && !planned.length) return null;
        const doneOfPlanned = planned.filter(t => t.done).length;
        return { done: done.length, planned: planned.length, rate: planned.length ? Math.round(doneOfPlanned / planned.length * 100) : 0, streak: longestStreak(done.map(when)),
            cat: top(count(done, t => t.category), 1)[0], dow: top(count(done, t => (parse(when(t)) || new Date()).getDay()), 1)[0] };
    }
    function kuliah(d, R) {
        const att = Object.entries(d.att || {}).map(([k, v]) => { const i = k.lastIndexOf('_'); return { c: k.slice(0, i), d: k.slice(i + 1), v }; }).filter(x => x.v && inR(x.d, R.f, R.t) && x.v.reason !== 'libur');
        const kt = arr(d.ktasks).filter(t => t && inR(String(t.deadline || '').slice(0, 10), R.f, R.t));
        if (!att.length && !kt.length) return null;
        const hadir = att.filter(x => x.v.status === 'hadir'), names = {}; arr(d.courses).forEach(c => { names[c.id] = c.nama; });
        const bestC = top(count(hadir, x => names[x.c] || ''), 1)[0];
        return { hadir: hadir.length, total: att.length, rate: att.length ? Math.round(hadir.length / att.length * 100) : 0, best: bestC, tugas: kt.length, tugasDone: kt.filter(t => t.done).length };
    }
    function meals(d, R) {
        const m = arr(d.meals).filter(r => r && inR(r.date, R.f, R.t));
        if (!m.length) return null;
        const rated = m.filter(r => r.rating > 0), spend = m.reduce((s, r) => s + (Number(r.price) || 0), 0);
        const food = top(count(m, r => String(r.name || '').trim().toLowerCase()), 1)[0], place = top(count(m, r => String(r.place || '').trim()), 1)[0], priciest = m.slice().sort((a, b) => (b.price || 0) - (a.price || 0))[0];
        return { n: m.length, spend, avg: rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : 0, food, place, priciest, fav: m.filter(r => r.favorite).length, own: m.filter(r => r.rice === 'own').length, bought: m.filter(r => r.rice === 'bought').length };
    }
    function wardrobe(d, R) {
        const w = d.ward || {}, days = Object.keys(w.log || {}).filter(x => inR(x, R.f, R.t));
        if (!days.length) return null;
        const names = {}; arr(w.items).forEach(i => { names[i.id] = i.name; });
        const worn = {}; days.forEach(x => arr(w.log[x].items).forEach(id => { if (names[id]) worn[names[id]] = (worn[names[id]] || 0) + 1; }));
        return { days: days.length, unique: Object.keys(worn).length, top: top(worn, 3), washes: arr(w.items).filter(i => inR(i.washedOn, R.f, R.t)).length };
    }
    function prayer(d, R) {
        const days = Object.entries((d.prayer && d.prayer.days) || {}).filter(([k, v]) => inR(k, R.f, R.t) && v && v.s && Object.keys(v.s).length);
        if (!days.length) return null;
        let done = 0, jamaah = 0; const full = [], puasa = Object.entries((d.prayer && d.prayer.days) || {}).filter(([k, v]) => inR(k, R.f, R.t) && v && v.pu === 1).length;
        days.forEach(([k, v]) => { let c = 0; PRAYERS.forEach(p => { const x = v.s[p]; if (x === 1 || x === 2) { done++; c++; if (x === 2) jamaah++; } }); if (c === 5) full.push(k); });
        return { days: days.length, done, jamaah, full: full.length, streak: longestStreak(full), puasa };
    }
    function journal(d, R) {
        const e = arr(d.journal).filter(x => x && inR(x.date, R.f, R.t)), n = arr(d.notes).filter(x => x && !x.trashed && inR(dayOf(x.created), R.f, R.t));
        if (!e.length && !n.length) return null;
        const rated = e.filter(x => x.rating > 0), best = rated.slice().sort((a, b) => b.rating - a.rating || b.date.localeCompare(a.date))[0], dist = count(rated, x => MOOD[x.rating]);
        return { entries: e.length, notes: n.length, avg: rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0, best, mood: top(dist, 1)[0] };
    }
    function savings(d, R) {
        const pots = arr(d.savings && d.savings.pots), ent = []; pots.forEach(p => arr(p.entries).forEach(e => { if (inR(e.date, R.f, R.t)) ent.push(e); }));
        if (!ent.length) return null;
        const setor = ent.filter(e => e.amount > 0).reduce((s, e) => s + e.amount, 0), tarik = -ent.filter(e => e.amount < 0).reduce((s, e) => s + e.amount, 0);
        return { setor, tarik, net: setor - tarik, n: ent.length, now: pots.reduce((s, p) => s + arr(p.entries).reduce((a, e) => a + e.amount, 0), 0) };
    }
    const catatan = (d, R) => { // jumlah semua pencatatan di periode
        const tx = arr(d.tx).filter(x => x && !x.isAdjustment && inR(x.tanggal, R.f, R.t)).length, ts = arr(d.tasks).filter(t => t && t.done && inR(t.doneAt ? dayOf(t.doneAt) : t.date, R.f, R.t)).length;
        const at = Object.keys(d.att || {}).filter(k => inR(k.slice(k.lastIndexOf('_') + 1), R.f, R.t)).length, ml = arr(d.meals).filter(r => r && inR(r.date, R.f, R.t)).length;
        const wl = Object.keys((d.ward || {}).log || {}).filter(x => inR(x, R.f, R.t)).length, pr = Object.keys((d.prayer || {}).days || {}).filter(x => inR(x, R.f, R.t)).length;
        const jr = arr(d.journal).filter(x => x && inR(x.date, R.f, R.t)).length, nt = arr(d.notes).filter(x => x && !x.trashed && inR(dayOf(x.created), R.f, R.t)).length;
        let sv = 0; arr(d.savings && d.savings.pots).forEach(p => arr(p.entries).forEach(e => { if (inR(e.date, R.f, R.t)) sv++; }));
        return tx + ts + at + ml + wl + pr + jr + nt + sv;
    };

    // ---------- slide ----------
    function build(d, period, t0) {
        const R = range(period, period.type === 'all' ? firstDay(d, t0) : '', t0), out = [], N = catatan(d, R);
        if (!N) return { R, slides: [], N: 0 };
        const add = s => out.push(s);
        add({ id: 'intro', icon: '🎁', kicker: 'BYgf Wrapped', title: R.label, big: nf(N), sub: `catatan yang kamu buat ${R.word}`, rows: [], c: ['#4f46e5', '#9333ea'], hl: null });
        const F = finance(d, R, t0);
        if (F) {
            const delta = F.prevKeluar > 0 ? Math.round((F.keluar - F.prevKeluar) / F.prevKeluar * 100) : null;
            add({ id: 'keuangan', icon: '💸', kicker: 'Keuangan', title: 'Pengeluaranmu', big: fmtRp(F.keluar), sub: delta == null ? `dari ${F.n} transaksi` : `${delta > 0 ? 'naik' : delta < 0 ? 'turun' : 'sama'} ${Math.abs(delta)}% dari periode sebelumnya`,
                rows: [['Pemasukan', fmtRp(F.masuk)], ['Selisih', (F.selisih < 0 ? '−' : '+') + fmtRp(Math.abs(F.selisih))], ...F.cats.map(([k, v]) => [`#${F.cats.findIndex(c => c[0] === k) + 1} ${clip(k, 16)}`, fmtRp(v)]), ...(F.big ? [['Terbesar', `${clip(F.big.keterangan || cap(F.big.kategori), 14)} · ${fmtRp(F.big.pengeluaran)}`]] : []), ['Hari tanpa jajan', `${F.noSpend} hari`]].slice(0, 7), c: ['#059669', '#0ea5e9'], hl: ['Pengeluaran', fmtRp(F.keluar)] });
        }
        const T = tasks(d, R);
        if (T) add({ id: 'tugas', icon: '✅', kicker: 'Tugas', title: 'Tugas selesai', big: nf(T.done), sub: T.planned ? `${T.rate}% dari ${T.planned} tugas terjadwal` : 'tugas kamu selesaikan', rows: [...(T.streak > 1 ? [['Beruntun terpanjang', `${T.streak} hari`]] : []), ...(T.cat ? [['Kategori terbanyak', `${T.cat[0]} (${T.cat[1]})`]] : []), ...(T.dow ? [['Hari paling produktif', DOWN[T.dow[0]]]] : [])], c: ['#f59e0b', '#ef4444'], hl: ['Tugas selesai', nf(T.done)] });
        const K = kuliah(d, R);
        if (K) add({ id: 'kuliah', icon: '🎓', kicker: 'Kuliah', title: 'Kehadiranmu', big: K.total ? `${K.rate}%` : nf(K.tugasDone), sub: K.total ? `hadir ${K.hadir} dari ${K.total} pertemuan tercatat` : 'tugas kuliah selesai', rows: [...(K.best ? [['Paling rajin', `${clip(K.best[0], 18)} (${K.best[1]}×)`]] : []), ...(K.tugas ? [['Tugas kuliah', `${K.tugasDone}/${K.tugas} selesai`]] : [])], c: ['#2563eb', '#7c3aed'], hl: ['Kehadiran', K.total ? `${K.rate}%` : '—'] });
        const M = meals(d, R);
        if (M) add({ id: 'makan', icon: '🍽️', kicker: 'Makan', title: 'Kali makan tercatat', big: nf(M.n), sub: `total ${fmtRp(M.spend)}${M.avg ? ` · rating rata-rata ${M.avg.toFixed(1)}⭐` : ''}`, rows: [...(M.food ? [['Paling sering', `${clip(cap(M.food[0]), 18)} (${M.food[1]}×)`]] : []), ...(M.place ? [['Tempat favorit', `${clip(M.place[0], 18)} (${M.place[1]}×)`]] : []), ...(M.priciest && M.priciest.price ? [['Termahal', `${clip(M.priciest.name, 12)} · ${fmtRp(M.priciest.price)}`]] : []), ...(M.own + M.bought ? [['Nasi sendiri / beli', `${M.own} / ${M.bought}`]] : [])], c: ['#ea580c', '#db2777'], hl: ['Makan tercatat', nf(M.n)] });
        const W = wardrobe(d, R);
        if (W) add({ id: 'lemari', icon: '👗', kicker: 'Lemari', title: 'Hari berpakaian tercatat', big: nf(W.days), sub: `${W.unique} pakaian berbeda dipakai`, rows: [...W.top.map(([k, v], i) => [`#${i + 1} ${clip(k, 18)}`, `${v}×`]), ...(W.washes ? [['Dicuci', `${W.washes} kali`]] : [])], c: ['#db2777', '#9333ea'], hl: ['Hari outfit', nf(W.days)] });
        const P = prayer(d, R);
        if (P) add({ id: 'sholat', icon: '🕌', kicker: 'Sholat', title: 'Sholat tercatat', big: nf(P.done), sub: `${P.jamaah} berjamaah · ${P.full} hari lengkap 5/5`, rows: [...(P.streak > 1 ? [['Lengkap beruntun terpanjang', `${P.streak} hari`]] : []), ...(P.puasa ? [['Hari puasa', `${P.puasa} hari`]] : [])], c: ['#0f766e', '#2563eb'], hl: ['Sholat', nf(P.done)] });
        const J = journal(d, R);
        if (J) add({ id: 'jurnal', icon: '📔', kicker: 'Jurnal', title: J.entries ? 'Hari yang kamu tulis' : 'Catatan baru', big: nf(J.entries || J.notes), sub: J.avg ? `suasana rata-rata ${J.avg.toFixed(1)}/5 ${MOOD[Math.round(J.avg)] || ''}` : 'entri jurnal', rows: [...(J.mood ? [['Paling sering', `${J.mood[0]} (${J.mood[1]}×)`]] : []), ...(J.best ? [['Hari terbaik', `${Mx.fmtDate(J.best.date, { day: 'numeric', month: 'short' })} ${MOOD[J.best.rating]}`]] : []), ...(J.best && J.best.good ? [['Disyukuri', clip(J.best.good, 22)]] : []), ...(J.notes ? [['Catatan baru', `${J.notes}`]] : [])], c: ['#7c3aed', '#db2777'], hl: ['Jurnal', nf(J.entries || J.notes)] });
        const S = savings(d, R);
        if (S) add({ id: 'tabungan', icon: '🐷', kicker: 'Tabungan', title: 'Tabunganmu', big: (S.net < 0 ? '−' : '+') + fmtRp(Math.abs(S.net)), sub: 'bersih bertambah di periode ini', rows: [['Setor', fmtRp(S.setor)], ['Tarik', fmtRp(S.tarik)], ['Total tabungan kini', fmtRp(S.now)]], c: ['#0891b2', '#16a34a'], hl: ['Tabungan', (S.net < 0 ? '−' : '+') + fmtRp(Math.abs(S.net))] });
        add({ id: 'outro', icon: '🌟', kicker: 'Ringkasan', title: 'Kilas balik kamu', big: '', sub: '', rows: out.filter(s => s.hl).map(s => s.hl).slice(0, 8), c: ['#1e1b4b', '#4f46e5'], hl: null });
        return { R, slides: out, N };
    }

    // ---------- gambar PNG ----------
    function wrap(ctx, text, maxW) { const w = String(text).split(' '), lines = []; let l = ''; w.forEach(x => { const t = l ? l + ' ' + x : x; if (ctx.measureText(t).width > maxW && l) { lines.push(l); l = x; } else l = t; }); if (l) lines.push(l); return lines; }
    function drawPng(s, label) {
        const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, s.c[0]); g.addColorStop(1, s.c[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.arc(W - 120, 180, 320, 0, 7); x.fill(); x.beginPath(); x.arc(100, H - 160, 260, 0, 7); x.fill();
        const F = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'left'; let y = 150;
        x.font = `700 40px ${F}`; x.globalAlpha = .85; x.fillText(`${s.kicker.toUpperCase()} · ${label}`, 80, y); x.globalAlpha = 1;
        x.font = `150px ${F}`; y += 190; x.fillText(s.icon, 80, y);
        x.font = `700 64px ${F}`; y += 110; wrap(x, s.title, W - 160).forEach(l => { x.fillText(l, 80, y); y += 74; });
        if (s.big) { let fs = 170; x.font = `800 ${fs}px ${F}`; while (x.measureText(s.big).width > W - 160 && fs > 60) { fs -= 8; x.font = `800 ${fs}px ${F}`; } y += 30; x.fillText(s.big, 80, y + fs * .6); y += fs * .6 + 30; }
        if (s.sub) { x.font = `500 44px ${F}`; x.globalAlpha = .92; wrap(x, s.sub, W - 160).forEach(l => { x.fillText(l, 80, y + 50); y += 58; }); x.globalAlpha = 1; y += 30; }
        x.font = `600 42px ${F}`; s.rows.slice(0, 8).forEach(([a, b]) => { x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(80, y, W - 160, 84); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(a, 104, y + 56); x.textAlign = 'right'; x.fillText(b, W - 104, y + 56); y += 100; });
        x.font = `600 34px ${F}`; x.globalAlpha = .85; const lw = x.measureText('BYgf Wrapped').width, lx = (W - (lw + 64)) / 2; if (window.BYLogo) BYLogo.draw(x, lx, H - 100, 48, '#ffffff', s.c[0]); x.textAlign = 'left'; x.fillText('BYgf Wrapped', lx + 64, H - 62); x.globalAlpha = 1;
        return new Promise(res => c.toBlob(b => res(b), 'image/png'));
    }

    // ---------- tampilan ----------
    const now = new Date(), ui = { type: 'month', y: now.getFullYear(), m: now.getMonth() };
    const root = () => document.getElementById('view-' + VIEW);
    const REDUCED = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const SLIDE_MS = 6500;
    const gather = () => {
        const kp = window.KuliahPro, mod = k => (AppModules.has(k) ? AppModules.get(k) : null), dl = mod('daily');
        return { tx: (App.State && App.State.transactions) || [], tasks: (dl && dl.tasks) || [], att: kp && kp.getAttendance ? kp.getAttendance() : {}, courses: kp && kp.getCourses ? kp.getCourses() : [],
            ktasks: kp && kp.getTasks ? kp.getTasks() : [], meals: (mod('meal') || {}).records || [], ward: mod('wardrobe') || {}, prayer: mod('prayer') || {}, journal: (mod('journal') || {}).entries || [], notes: (mod('notes') || {}).notes || [], savings: mod('savings') || {} };
    };
    const MSHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    // ----- halaman pemilih periode -----
    function render() {
        const r = root(); if (!r) return;
        const d = gather(), t0 = today(), first = firstDay(d, t0), minY = Number(first.slice(0, 4)), curY = now.getFullYear();
        ui.y = Math.max(minY, Math.min(curY, ui.y)); if (ui.type === 'month' && ui.y === curY && ui.m > now.getMonth()) ui.m = now.getMonth();
        const data = build(d, ui, t0), R = data.R, feat = Math.max(0, data.slides.length - 2);
        const yearNav = ui.type === 'all' ? '' : `<div class="mx-row wr-nav"><button type="button" class="mx-btn mx-btn-sm" data-act="py" data-n="-1" aria-label="Tahun sebelumnya"${ui.y > minY ? '' : ' disabled'}>‹</button><b class="wr-pl">${ui.y}</b><button type="button" class="mx-btn mx-btn-sm" data-act="py" data-n="1" aria-label="Tahun berikutnya"${ui.y < curY ? '' : ' disabled'}>›</button></div>`;
        const months = ui.type !== 'month' ? '' : `<div class="wr-months" role="group" aria-label="Pilih bulan">${MSHORT.map((n, i) => {
            const fut = ui.y === curY && i > now.getMonth(), has = !fut && catatan(d, range({ type: 'month', y: ui.y, m: i }, '', t0)) > 0;
            return `<button type="button" class="wr-mo${ui.m === i ? ' on' : ''}${has ? ' has' : ''}" data-act="pm" data-m="${i}" aria-pressed="${ui.m === i}"${fut ? ' disabled' : ''}>${n}${has ? '<i aria-hidden="true"></i>' : ''}</button>`;
        }).join('')}</div>`;
        const chip = (v, l) => `<button type="button" class="mx-chip${ui.type === v ? ' on' : ''}" data-act="type" data-v="${v}" aria-pressed="${ui.type === v}">${l}</button>`;
        r.innerHTML = `<div class="mx-head"><div><h2>🎁 Wrapped</h2><p class="mx-muted mx-xs">Pilih periode kilas balik, lalu putar.</p></div></div>
        <div class="mx-card wr-ctl"><div class="mx-chips" role="group" aria-label="Jenis periode">${chip('month', 'Bulanan')}${chip('year', 'Tahunan')}${chip('all', 'Semua')}</div>${yearNav}${months}
        <div class="wr-hero"><span class="wr-hero-ic" aria-hidden="true">🎁</span><div><b>${esc(R.label)}</b><small>${data.N ? `${nf(data.N)} catatan dari ${feat} fitur` : 'Belum ada catatan di periode ini'}</small></div></div>
        <button type="button" class="mx-btn mx-btn-primary wr-play" data-act="play"${data.N ? '' : ' disabled'}>▶ Putar Wrapped</button></div>`;
    }

    // ----- popup story -----
    let pop = null;
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    function slideEl(s, R) {
        const rows = s.rows.slice(0, 8).map(([a, b], i) => `<div class="wr-row" style="--d:${.75 + i * .09}s"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('');
        const el = document.createElement('div'); el.className = 'wr-s'; el.style.background = `linear-gradient(135deg,${s.c[0]},${s.c[1]})`;
        el.innerHTML = `<span class="wr-orb a" aria-hidden="true"></span><span class="wr-orb b" aria-hidden="true"></span><div class="wr-in"><div class="wr-kick" style="--d:.1s">${esc(s.kicker)} · ${esc(R.label)}</div><div class="wr-ic" style="--d:.2s" aria-hidden="true">${s.icon}</div><h3 style="--d:.35s">${esc(s.title)}</h3>${s.big ? `<div class="wr-big" style="--d:.45s" data-big>${esc(s.big)}</div>` : ''}${s.sub ? `<p class="wr-sub" style="--d:.6s">${esc(s.sub)}</p>` : ''}<div class="wr-rows">${rows}</div></div>`;
        return el;
    }
    function countUp(el, text) {   // angka pertama di teks "berhitung naik"; teks akhir selalu persis aslinya
        const m = /\d[\d.]*/.exec(text); if (!m || REDUCED()) return;
        const target = parseInt(m[0].replace(/\./g, ''), 10); if (!(target > 0) || !isFinite(target)) return;
        const pre = text.slice(0, m.index), post = text.slice(m.index + m[0].length), t1 = performance.now(), D = 1000;
        const step = t => { if (!el.isConnected) return; const k = Math.min(1, (t - t1) / D); if (k >= 1) { el.textContent = text; return; } el.textContent = pre + nf(target * (1 - Math.pow(1 - k, 3))) + post; requestAnimationFrame(step); };
        el.textContent = pre + '0' + post; setTimeout(() => requestAnimationFrame(step), 450);
    }
    const syncPause = () => { if (pop) { const on = pop.manual || pop.hold; pop.el.classList.toggle('paused', on); const b = pop.el.querySelector('[data-pa="pause"]'); if (b) { b.textContent = pop.manual ? '▶' : '⏸'; b.setAttribute('aria-label', pop.manual ? 'Lanjutkan' : 'Jeda'); } } };
    function paintBars() {
        const bars = pop.el.querySelectorAll('.wr-bars i');
        bars.forEach((b, n) => { b.classList.remove('done', 'cur'); if (n < pop.i) b.classList.add('done'); });
        const cur = bars[pop.i]; if (cur) { void cur.offsetWidth; cur.classList.add('cur'); }
    }
    function goTo(n, first) {
        if (!pop) return; const sl = pop.data.slides; n = clamp(n, 0, sl.length - 1); if (!first && n === pop.i) return;
        const dir = n >= pop.i ? 1 : -1, old = pop.cur, el = slideEl(sl[n], pop.data.R);
        el.classList.add(first ? 'first' : dir > 0 ? 'in-r' : 'in-l'); pop.stage.appendChild(el);
        if (old) { old.classList.add(dir > 0 ? 'out-l' : 'out-r'); setTimeout(() => old.remove(), 480); }
        pop.cur = el; pop.i = n; paintBars();
        const big = el.querySelector('[data-big]'); if (big) countUp(big, sl[n].big);
        if (n === sl.length - 1 && !pop.fired) { pop.fired = true; if (window.BYFun && BYFun.confetti && !REDUCED()) setTimeout(() => { try { BYFun.confetti(120); } catch (e) { /* hiasan saja */ } }, 500); }
        pop.el.querySelector('[data-pa="prev"]').disabled = n === 0;
    }
    function openPop() {
        if (pop) return; const data = build(gather(), ui, today()); if (!data.slides.length) return;
        const el = document.createElement('div'); el.className = 'wr-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Wrapped ' + data.R.label);
        el.innerHTML = `<div class="wr-bg" data-pa="close"></div><div class="wr-frame"><div class="wr-stage"></div>
            <div class="wr-bars" aria-hidden="true">${data.slides.map(() => '<i><b></b></i>').join('')}</div>
            <button type="button" class="wr-zone l" data-pa="prev" tabindex="-1" aria-label="Sebelumnya"></button><button type="button" class="wr-zone r" data-pa="next" tabindex="-1" aria-label="Berikutnya"></button>
            <div class="wr-top"><button type="button" class="wr-ctlb" data-pa="pause" aria-label="Jeda">⏸</button><button type="button" class="wr-ctlb" data-pa="png" aria-label="Simpan sebagai gambar">🖼</button><button type="button" class="wr-ctlb" data-pa="close" aria-label="Tutup">✕</button></div></div>`;
        pop = { el, data, i: 0, cur: null, stage: el.querySelector('.wr-stage'), manual: false, hold: false, fired: false, opener: document.activeElement, x0: null, swiped: false, held: false, holdT: 0, keyFn: null };
        document.body.appendChild(el); document.documentElement.classList.add('wr-lock');
        goTo(0, true); if (REDUCED()) pop.el.classList.add('static');
        const frame = el.querySelector('.wr-frame');
        el.addEventListener('animationend', e => { if (pop && e.animationName === 'wrFill' && e.target.parentElement && e.target.parentElement.classList.contains('cur') && pop.i < pop.data.slides.length - 1) goTo(pop.i + 1); });
        el.addEventListener('click', e => {
            const b = e.target.closest('[data-pa]'); if (!b) return; if (pop.swiped || pop.held) { pop.swiped = pop.held = false; return; }
            const a = b.dataset.pa;
            if (a === 'close') closePop(); else if (a === 'prev') goTo(pop.i - 1); else if (a === 'next') goTo(pop.i + 1);
            else if (a === 'pause') { pop.manual = !pop.manual; syncPause(); } else if (a === 'png') { pop.manual = true; syncPause(); savePng(); }
        });
        frame.addEventListener('pointerdown', e => { if (e.target.closest('.wr-top')) return; pop.x0 = e.clientX; pop.swiped = pop.held = false; clearTimeout(pop.holdT); pop.holdT = setTimeout(() => { pop.held = true; pop.hold = true; syncPause(); }, 320); });
        const up = e => { if (!pop) return; clearTimeout(pop.holdT); if (pop.hold) { pop.hold = false; syncPause(); } if (pop.x0 == null) return; const dx = e.clientX - pop.x0; pop.x0 = null; if (e.type === 'pointerup' && Math.abs(dx) > 50) { pop.swiped = true; pop.held = false; goTo(pop.i + (dx < 0 ? 1 : -1)); } };
        frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
        pop.keyFn = e => {
            if (!pop || document.querySelector('.mx-overlay')) return;
            if (e.key === 'Escape') closePop(); else if (e.key === 'ArrowRight') goTo(pop.i + 1); else if (e.key === 'ArrowLeft') goTo(pop.i - 1);
            else if (e.key === 'Tab') { const c = [...el.querySelectorAll('.wr-ctlb')], k = c.indexOf(document.activeElement); e.preventDefault(); c[(k + (e.shiftKey ? -1 : 1) + c.length) % c.length].focus(); }
        };
        document.addEventListener('keydown', pop.keyFn);
        const close = el.querySelector('.wr-ctlb[data-pa="close"]'); if (close) close.focus({ preventScroll: true });
    }
    function closePop() {
        if (!pop) return; const p = pop; pop = null; clearTimeout(p.holdT); document.removeEventListener('keydown', p.keyFn);
        p.el.classList.add('out'); document.documentElement.classList.remove('wr-lock');
        setTimeout(() => p.el.remove(), REDUCED() ? 0 : 260);
        if (p.opener && p.opener.isConnected && p.opener.focus) { try { p.opener.focus({ preventScroll: true }); } catch (e) { /* abaikan */ } }
    }
    async function savePng() {
        if (!pop) return; const sl = pop.data.slides[pop.i], R = pop.data.R, blob = await drawPng(sl, R.label); if (!blob) return Mx.toast('Gagal membuat gambar', 'error');
        const url = URL.createObjectURL(blob), name = `bygf-wrapped-${sl.id}-${R.label.replace(/\s+/g, '-').toLowerCase()}.png`;
        const canShare = navigator.canShare && navigator.canShare({ files: [new File([blob], name, { type: 'image/png' })] });
        Mx.modal({ title: `${sl.kicker} · ${R.label}`, size: 480, body: `<img alt="Wrapped ${esc(sl.kicker)}" src="${url}" class="wr-png"><div class="mx-row"><a class="mx-btn mx-btn-primary" download="${esc(name)}" href="${url}">⬇ Unduh PNG</a>${canShare ? '<button type="button" class="mx-btn" id="wrShare">Bagikan</button>' : ''}</div><p class="mx-muted mx-xs">Jika unduhan tidak jalan, tahan gambar lalu simpan.</p>`,
            onMount: api => { const b = api.body.querySelector('#wrShare'); if (b) b.addEventListener('click', () => navigator.share({ files: [new File([blob], name, { type: 'image/png' })] }).catch(() => {})); } });
    }
    const acts = {
        type: el => { ui.type = el.dataset.v; render(); },
        py: el => { ui.y += Number(el.dataset.n) || 0; render(); },
        pm: el => { ui.m = clamp(Number(el.dataset.m) || 0, 0, 11); render(); },
        play: openPop
    };

    AppModules.register(KEY, {
        label: 'Wrapped', views: [VIEW], normalize: () => ({}), validate: () => [],
        init() { const r = root(); if (r) Mx.delegate(r, acts); },
        show() { render(); },
        refresh() { const r = root(); if (r && r.classList.contains('active') && !pop && !document.querySelector('.mx-overlay')) render(); },
        build: (d, p, t0) => build(d, p, t0 || today())
    });
})();
