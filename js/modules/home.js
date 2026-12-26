/* ==========================================================================
   MODUL BERANDA "HARI INI" — ringkasan satu layar dari semua fitur (hanya baca; tanpa data sendiri)
   Sumber: jadwal & tugas Kuliah, Tugas, jadwal Makan, saldo & pengeluaran, Jurnal harian.
   ========================================================================== */
(function () {
    'use strict';
    const { esc, today } = Mx;
    const root = () => document.getElementById('view-home-today');
    const mod = k => (window.AppModules && AppModules.has(k)) ? AppModules.get(k) : null;
    const api = k => (window.AppModules && AppModules.api) ? AppModules.api(k) : null;
    const RATE = { 1: '😞', 2: '😕', 3: '😐', 4: '🙂', 5: '😄' };
    const go = (g, sub) => { if (!window.App || !App.UI) return; if (sub) App.UI._lastSubTab[g] = sub; App.UI.switchMainGroup(g); };

    function greeting() { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }
    const hm = s => (s || '').slice(0, 5);

    function agendaTugas() {
        const d = mod('daily'), t0 = today(), out = { overdue: [], today: [] };
        ((d && d.tasks) || []).filter(t => !t.done && t.date).forEach(t => { if (t.date < t0) out.overdue.push(t); else if (t.date === t0) out.today.push(t); });
        const rank = { high: 0, medium: 1, low: 2, none: 3 }, by = (a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3) || (a.time || '99').localeCompare(b.time || '99');
        out.overdue.sort(by); out.today.sort(by); return out;
    }
    function kuliahTugas() { // tugas kuliah belum selesai: terlambat atau deadline <= 3 hari lagi
        if (!window.KuliahPro || !KuliahPro.getTasks) return [];
        const limit = Mx.addDays(today(), 3);
        return KuliahPro.getTasks().filter(t => !t.done && t.deadline && t.deadline.slice(0, 10) <= limit).sort((a, b) => a.deadline.localeCompare(b.deadline));
    }
    function monthFinance() {
        const st = window.App && App.State; if (!st) return { in: 0, out: 0 };
        const m = today().slice(0, 7); let i = 0, o = 0;
        (st.transactions || []).forEach(t => { if (!t.isAdjustment && String(t.tanggal).startsWith(m)) { i += t.pemasukan || 0; o += t.pengeluaran || 0; } });
        return { in: i, out: o };
    }

    const card = (cls, title, body, act) => `<section class="mx-card hm-card ${cls}"><div class="hm-head"><h3 class="mx-h3">${title}</h3>${act || ''}</div>${body}</section>`;
    const row = (dot, main, sub, tag) => `<div class="hm-row"><i class="hm-dot" style="background:${dot}"></i><div class="hm-main"><b>${esc(main)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${tag ? `<span class="mx-pill">${esc(tag)}</span>` : ''}</div>`;
    const more = (g, sub, label) => `<button type="button" class="hm-link" data-go="${g}" data-sub="${sub || ''}">${label} ›</button>`;

    function render() {
        const el = root(); if (!el) return;
        const t0 = today(), name = (window.App && App.State && App.State.user && (App.State.user.displayName || App.State.user.name)) || '';
        const sched = (window.KuliahPro && KuliahPro.todaySchedule) ? KuliahPro.todaySchedule() : [];
        const ag = agendaTugas(), kt = kuliahTugas();
        const meal = (api('meal') && api('meal').todayItems) ? api('meal').todayItems() : [];
        const fin = monthFinance();
        const bal = (document.getElementById('homeNetBalance') || {}).textContent || '';
        const entry = ((mod('journal') && mod('journal').entries) || []).find(e => e.date === t0);
        const pri = { high: '#ef4444', medium: '#f59e0b', low: '#3b82f6', none: '#94a3b8' };

        const kuliahBody = sched.length ? sched.map(s => row(s.libur ? '#94a3b8' : '#4f46e5', s.nama, [hm(s.jamMulai) && `${hm(s.jamMulai)}–${hm(s.jamSelesai)}`, s.mode === 'online' ? 'Online' : s.lokasi].filter(Boolean).join(' · '), s.libur ? 'Libur' : s.status === 'hadir' ? '✅ Hadir' : s.status ? '❌ Tidak hadir' : '')).join('') : Mx.empty('🎓', 'Tidak ada kuliah hari ini');
        const tugasRows = [...ag.overdue.slice(0, 4).map(t => row(pri[t.priority], t.title, 'Terlewat · ' + Mx.fmtDate(t.date), 'Terlambat')), ...ag.today.slice(0, 6).map(t => row(pri[t.priority], t.title, t.time ? 'Pukul ' + t.time : '', 'Hari ini')),
            ...kt.slice(0, 4).map(t => row('#4f46e5', '🎓 ' + t.judul, (t.matkul ? t.matkul + ' · ' : '') + 'Deadline ' + Mx.fmtDate(t.deadline.slice(0, 10)), t.deadline.slice(0, 10) < t0 ? 'Terlambat' : ''))];
        const sh = api('prayer') && api('prayer').homeInfo ? api('prayer').homeInfo() : null;
        const shBody = sh && sh.ok ? `${row(sh.pending.length ? '#f59e0b' : '#10b981', sh.next ? `${sh.next.nm} ${sh.next.time}${sh.next.tomorrow ? ' (besok)' : ''}` : 'Sholat', `${sh.done}/5 hari ini${sh.streak ? ' · 🔥 ' + sh.streak + ' hari beruntun' : ''}`, sh.pending.length ? 'Belum dicatat' : '')}<div class="hm-sholat-line">Bybi: ${esc(sh.line)}</div>` : Mx.empty('🕌', 'Jadwal sholat belum tersedia');
        const mealBody = meal.length ? meal.map(m => row(m.done ? '#10b981' : '#f59e0b', m.name, [m.slot, m.time].filter(Boolean).join(' · '), m.done ? '✅' : '')).join('') : Mx.empty('🍽️', 'Belum ada makanan dicatat hari ini');
        const jr = entry && (entry.rating || entry.good || entry.problem || entry.lesson || entry.tomorrow || entry.note)
            ? `<div class="hm-journal"><span class="hm-emoji">${entry.rating ? RATE[entry.rating] : '📝'}</span><div><b>${entry.rating ? 'Rating ' + entry.rating + '/5' : 'Jurnal terisi'}</b><small>${esc((entry.good || entry.problem || entry.note || entry.lesson || '').slice(0, 90))}</small></div></div>`
            : `<p class="mx-muted">Belum diisi. Ceritakan suasana harimu — hanya butuh satu menit.</p><button type="button" class="mx-btn mx-btn-primary" data-go="notes" data-sub="jr-today">Isi jurnal hari ini</button>`;

        const wd = api('wardrobe'), op = wd && wd.planToday ? wd.planToday() : null;   // outfit yang direncanakan hari ini (Plan Outfit)
        const outfitCard = op ? card('hm-outfit', '👗 Outfit hari ini', `<div class="hm-outfit">${op.html}<div class="hm-main"><b>${esc(op.names.join(' + '))}</b><small>${op.done ? '✓ Sudah dicatat di Pakaian Hari Ini' : 'Sesuai Plan Outfit-mu'}</small></div></div>${op.done ? '' : '<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" data-fn="wearplan">👚 Pakai sekarang</button>'}`, more('lemari', 'lm-plan', 'Plan')) : '';

        const evA = api('events'), evs = evA && evA.upcoming ? evA.upcoming(today(), 30).slice(0, 3) : [];   // Hari Penting terdekat
        const evCard = evs.length ? card('hm-events', '📌 Hari penting', evs.map(e => `<div class="hm-ev${e.left === 0 ? ' now' : ''}"><span aria-hidden="true">${e.icon}</span><b>${esc(e.name)}${e.years ? ` <small>ke-${e.years}</small>` : ''}</b><em>${e.left === 0 ? 'Hari ini 🎉' : e.left === 1 ? 'Besok' : e.left + ' hari'}</em></div>`).join(''), more('daily', 'ev-hari', 'Semua')) : '';

        const F = window.BYFun, fun = F ? (() => {
            const days = F.activityDays(), st = F.streak(days), sc = F.todayScore(), mood = F.MOODS[Math.min(4, sc.score)], stg = F.stage(days.size), nx = [[3, 'Anak Bybi'], [14, 'Bybi Remaja'], [45, 'Bybi Dewasa'], [120, 'Bybi Legenda']].find(x => x[0] > days.size);
            const badges = F.badgeList(), got = badges.filter(b => b.ok).length, tb = F.throwback();
            const bybi = card('hm-bybi', 'Bybi', `<div class="fn-wrap"><button type="button" class="fn-bybi-btn" data-fn="tap" aria-label="Sentuh Bybi">${F.face(mood.face)}</button><div class="fn-info"><div class="fn-bubble" id="fnSay" aria-live="polite">${esc(F._pick(mood.say))}</div>
                <div class="fn-meta"><span class="mx-pill">${stg[1]} ${stg[2]}</span><span class="mx-pill">🔥 Streak ${st} hari</span><span class="mx-pill">📅 ${days.size} hari aktif</span></div>
                <div class="fn-dots" role="img" aria-label="${sc.done} dari ${sc.total} kegiatan hari ini beres">${sc.parts.map(p => `<span class="fn-dot${p[1] ? ' on' : ''}" title="${p[0]}">${p[1] ? '✓' : ''}</span>`).join('')}<small class="mx-muted">${sc.done}/${sc.total} beres hari ini</small></div>
                ${nx ? `<small class="mx-muted">Tumbuh jadi ${nx[1]} setelah ${nx[0] - days.size} hari aktif lagi</small>` : '<small class="mx-muted">Bybi sudah mencapai bentuk terakhir 🎉</small>'}</div></div>`);
            const badgeCard = card('hm-badge', `🏅 Lencana (${got}/${badges.length})`, `<div class="fn-badges">${badges.map(b => `<div class="fn-badge ${b.ok ? 'on' : 'off'}" title="${esc(b.name + ' — ' + b.how)}"><span class="fn-bi">${b.ok ? b.icon : '🔒'}</span><small>${esc(b.name)}</small></div>`).join('')}</div><small class="mx-muted">Ketuk-tahan lencana untuk melihat syaratnya.</small>`);
            const tbCard = tb ? card('hm-throw', '📮 Hari ini di masa lalu', `<div class="hm-journal"><span class="hm-emoji">${tb[0].rating ? RATE[tb[0].rating] : '📝'}</span><div><b>${esc(tb[1])} · ${esc(Mx.fmtDate(tb[0].date))}</b><small>${esc((tb[0].good || tb[0].note || tb[0].lesson || tb[0].problem || tb[0].tomorrow || '').slice(0, 140))}</small></div></div>`, `<button type="button" class="hm-link" data-fn="open-journal" data-date="${esc(tb[0].date)}">Baca ›</button>`) : '';
            return { bybi, badgeCard, tbCard };
        })() : { bybi: '', badgeCard: '', tbCard: '' };
        el.innerHTML = `${window.BYBanner ? BYBanner.html() : ''}<div class="mx-head"><div><h2 class="mx-h2">${greeting()}${name ? ', ' + esc(name) : ''} 👋</h2><p class="mx-muted">${esc(Mx.fmtDateLong(t0))}</p></div></div>
        <div class="hm-quick" role="group" aria-label="Aksi cepat"><button type="button" class="mx-btn" data-go="keuangan" data-sub="input">💸 Catat transaksi</button><button type="button" class="mx-btn" data-go="daily" data-sub="daily-home">✅ Tugas</button><button type="button" class="mx-btn" data-go="kuliah" data-sub="ck-catat">✍️ Catat kuliah</button><button type="button" class="mx-btn" data-go="notes" data-sub="jr-today">📔 Jurnal</button><button type="button" class="mx-btn" data-fn="spin">🎲 Makan apa?</button></div>
        ${fun.bybi}
        <div class="hm-grid">
        ${outfitCard}
        ${evCard}
        ${card('hm-fin', '💰 Keuangan', `<div class="hm-bal">${esc(bal || '—')}</div><small class="mx-muted">Saldo bersih</small><div class="hm-two"><div><span class="hm-in">⬆ ${esc(Mx.fmtRp(fin.in))}</span><small>masuk bulan ini</small></div><div><span class="hm-out">⬇ ${esc(Mx.fmtRp(fin.out))}</span><small>keluar bulan ini</small></div></div>`, more('keuangan', 'input', 'Buka'))}
        ${card('hm-jr', '📔 Jurnal hari ini', jr)}
        ${card('hm-kuliah', '🎓 Kuliah hari ini', kuliahBody, more('kuliah', 'kuliah', 'Jadwal'))}
        ${card('hm-tugas', '✅ Tugas', tugasRows.length ? tugasRows.join('') : Mx.empty('🎉', 'Tidak ada tugas yang perlu dikejar'), more('daily', 'daily-home', 'Semua tugas'))}
        ${sh ? card('hm-sholat', '🕌 Sholat', shBody, more('sholat', 'sh-hari', 'Buka')) : ''}
        ${card('hm-meal', '🍽️ Makan hari ini', mealBody, `<button type="button" class="hm-link" data-fn="spin">🎲 Acak</button> ` + more('makan', 'mk-today', 'Catat'))}
        ${fun.tbCard}${fun.badgeCard}
        </div>`;
        hideHiddenTabs(el);
    }
    // Tab yang disembunyikan di Pengaturan: kartu dan tombol cepatnya ikut hilang dari Beranda (data tetap ada)
    const CARD_TAB = { 'hm-kuliah': 'kuliah', 'hm-tugas': 'daily-home', 'hm-sholat': 'sholat', 'hm-meal': 'makan', 'hm-outfit': 'lemari', 'hm-events': 'ev-hari', 'hm-fin': 'input', 'hm-jr': 'jr-today', 'hm-throw': 'jr-today' };
    function hideHiddenTabs(el) {
        const U = window.App && App.UI; if (!U || !U.isTabHidden) return;
        Object.entries(CARD_TAB).forEach(([cls, tab]) => { if (U.isTabHidden(tab)) el.querySelectorAll('.' + cls).forEach(n => n.remove()); });
        if (U.isTabHidden('makan')) el.querySelectorAll('.hm-quick [data-fn="spin"]').forEach(n => n.remove());
        el.querySelectorAll('.hm-quick [data-go]').forEach(b => { const g = b.dataset.go, sub = b.dataset.sub; if (U.isTabHidden(sub || g) || U.isTabHidden(g)) b.remove(); });
    }

    AppModules.register('home', {
        label: 'Beranda', views: ['home-today'], normalize: () => ({}), validate: () => [],
        init() {
            const r = root(); if (!r) return; let taps = 0;
            r.addEventListener('click', e => {
                const b = e.target.closest('[data-go]'); if (b) { go(b.dataset.go, b.dataset.sub); return; }
                const f = e.target.closest('[data-fn]'); if (!f) return;
                if (f.dataset.fn === 'wearplan') { const w = api('wardrobe'); if (w && w.wearPlan && w.wearPlan()) { Mx.toast('Dicatat ke Pakaian Hari Ini'); render(); } else Mx.toast('Pakaian rencana sudah tidak ada', 'error'); return; }
                if (!window.BYFun) return;
                if (f.dataset.fn === 'spin') BYFun.spinFood();
                else if (f.dataset.fn === 'open-journal') { const j = mod('journal'); if (j && j.openDate) j.openDate(f.dataset.date); else go('notes', 'jr-today'); }
                else if (f.dataset.fn === 'tap') {
                    const say = r.querySelector('#fnSay'), sv = f.querySelector('svg'); taps++;
                    if (say) say.textContent = BYFun.TAPS[Math.floor(Math.random() * BYFun.TAPS.length)];
                    if (sv) { sv.classList.remove('fn-boing'); void sv.getBoundingClientRect(); sv.classList.add('fn-boing'); }
                    if (taps % 5 === 0) BYFun.confetti(90);
                }
            });
        },
        show() { render(); if (window.BYFun) setTimeout(() => BYFun.celebrateNew(), 400); },
        refresh() { const r = root(); if (r && r.classList.contains('active')) render(); }
    });
})();
