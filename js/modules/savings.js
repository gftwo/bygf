/* ==========================================================================
   MODUL TABUNGAN (sub-tab Keuangan › Tabungan)
   Satu tabungan = satu barang/tujuan, dengan foto, target, tanggal batas, dan jadwal setor harian/mingguan/bulanan.
   Saldo tabungan berdiri sendiri: TIDAK masuk ke saldo Cash/Saldo, total saldo, Alokasi, Laporan, maupun widget.
   Data: AppModules 'savings' = { pots: [{ id, name, icon, photo, target, due, start, freq, remind, created, entries: [{ id, date, amount, note, acc }] }] }
   - due (opsional, 'YYYY-MM-DD') = tanggal batas terkumpul. Bersama target dan freq ('daily'|'weekly'|'monthly') membentuk jadwal:
     rentang start→due dibagi per periode, target per periode = (target − saldo awal) ÷ jumlah periode, dibulatkan ke atas per Rp1.000.
     Periode dicoret (full) bila total setoran di periode itu ≥ target per periode. Tarik dan "Saldo awal" tidak dihitung sebagai setoran periode.
   - start (opsional) = tanggal mulai jadwal; kosong = tanggal pot dibuat. freq kosong = 'weekly'. remind kosong = true (pengingat setoran, lihat notify.js).
   - amount > 0 = setor, amount < 0 = tarik. Saldo selalu dihitung dari jumlah entri (tidak disimpan terpisah → tidak bisa selisih).
   - Saldo awal dicatat sebagai entri pertama "Saldo awal".
   - entri.acc ('' | 'cash' | 'saldo:<dompet>') = akun asal/tujuan uang. SETOR WAJIB memilih akun dan tidak boleh melebihi saldo akun itu:
     setor memotong akun, tarik menambahkannya (dipakai App.UI.getBalances lewat moves()). Saldo tabungannya sendiri tetap tidak masuk
     total saldo. acc kosong hanya untuk "Saldo awal" atau catatan lama (bisa dihubungkan ke akun lewat tombol 🔗).
   Data lama (tanpa photo/freq/start/remind) tetap terbaca; tanpa tanggal batas, kartu tampil seperti sebelumnya (tanpa kalender).
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'savings', VIEW = 'tb-tabungan', ICONS = ['🐷', '💰', '🏦', '🎯', '💻', '📱', '✈️', '🎓', '🏠', '🛟', '🎁', '💍'];
    const FREQ = { daily: ['Harian', 'hari'], weekly: ['Mingguan', 'minggu'], monthly: ['Bulanan', 'bulan'] };
    const MAXP = { daily: 400, weekly: 420, monthly: 120 };   // batas jumlah periode per jadwal
    const COLORS = ['#e0623f', '#2f9e6f', '#d99a1f', '#4a7bd1', '#8a4fa0', '#3b9aa8'];
    const { esc, uid, today, fmtRp, fmtDate, parseRp, byId } = Mx;
    const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
    const D = () => AppModules.get(KEY), save = () => AppModules.changed(KEY);
    const root = () => document.getElementById('view-' + VIEW);
    const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const balance = p => p.entries.reduce((s, e) => s + e.amount, 0);
    const total = () => D().pots.reduce((s, p) => s + balance(p), 0);
    const initial = p => p.entries.reduce((s, e) => e.note === 'Saldo awal' && e.amount > 0 ? s + e.amount : s, 0);
    const dayNo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
    const diffDays = (a, b) => dayNo(b) - dayNo(a);
    const short = n => n >= 1e6 ? (+(n / 1e6).toFixed(1)) + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(Math.round(n));
    const addMonths = (s, n) => { const d = Mx.parse(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return Mx.iso(d); };

    // Rencana menuju target (murni, bisa diuji): { tone: 'ok'|'warn'|'bad'|'done', lines: [teks] }; null bila tak ada target.
    // Dipakai untuk tabungan tanpa jadwal (belum ada tanggal batas) — yang berjadwal memakai status dari schedule().
    function plan(p, t) {
        if (!p.target) return null; const bal = balance(p), left = p.target - bal;
        if (left <= 0) return { tone: 'done', lines: ['🎉 Target tercapai'] };
        const lines = [`Kurang ${fmtRp(left)}`]; let tone = 'ok';
        const pace = p.entries.filter(e => e.note !== 'Saldo awal' && diffDays(e.date, t) >= 0 && diffDays(e.date, t) < 30).reduce((s, e) => s + e.amount, 0) / 30;   // laju bersih per hari
        const eta = pace > 0 ? Math.ceil(left / pace) : null;
        if (p.due) {
            const days = diffDays(t, p.due);
            if (days < 0) { tone = 'bad'; lines.push(`Lewat ${-days} hari dari target tanggal`); }
            else if (days === 0) { tone = 'bad'; lines.push('Target tanggal hari ini'); }
            else {
                const perWeek = Math.ceil(left / (days / 7)), perMonth = Math.ceil(left / (days / 30.4));
                lines.push(days >= 14 ? `Perlu ±${fmtRp(perWeek)}/minggu atau ±${fmtRp(perMonth)}/bulan (${days} hari lagi)` : `Perlu ±${fmtRp(Math.ceil(left / days))}/hari (${days} hari lagi)`);
                if (eta != null && eta > days) tone = 'warn';
            }
        }
        if (eta != null) { const when = Mx.addDays(t, eta); lines.push(`Laju 30 hari terakhir: tercapai ±${fmtDate(when, { day: 'numeric', month: 'short', year: 'numeric' })}${p.due && when > p.due ? ' (setelah target)' : p.due ? ' (tepat waktu)' : ''}`); }
        else lines.push('Belum ada setoran 30 hari terakhir untuk memproyeksikan');
        return { tone, lines };
    }

    // ---------- jadwal setoran (fungsi murni, bisa diuji) ----------
    // Daftar periode [{s,e}] dari start sampai due. null bila tidak valid atau terlalu panjang untuk freq itu.
    function periodsOf(start, due, freq) {
        if (!isDate(start) || !isDate(due) || start > due || !FREQ[freq]) return null;
        const P = []; let s = start, i = 0;
        while (s <= due) {
            if (P.length >= MAXP[freq]) return null;
            let e = freq === 'daily' ? s : freq === 'weekly' ? Mx.addDays(s, 6) : Mx.addDays(addMonths(start, i + 1), -1);
            if (e > due) e = due;
            P.push({ s, e }); s = Mx.addDays(e, 1); i++;
        }
        return P;
    }
    const perOf = (need, n) => need > 0 ? Math.max(1000, Math.ceil(need / Math.max(1, n) / 1000) * 1000) : 0;
    const startOf = p => isDate(p.start) ? p.start : p.created;
    // Status jadwal sebuah tabungan pada tanggal t; null bila tak ada jadwal (tanpa target/tanggal batas atau rentang tidak valid).
    function schedule(p, t) {
        if (!(p.target > 0) || !isDate(p.due)) return null;
        const start = startOf(p), P = periodsOf(start, p.due, p.freq); if (!P) return null;
        const base = initial(p), need = Math.max(0, p.target - base), per = perOf(need, P.length), bal = balance(p);
        const dep = p.entries.filter(e => e.amount > 0 && e.note !== 'Saldo awal');
        const tots = P.map(q => dep.reduce((s, e) => e.date >= q.s && e.date <= q.e ? s + e.amount : s, 0));
        const done = bal >= p.target, late = !done && t > p.due;
        const stateOf = i => { const q = P[i], v = tots[i]; if (v >= per) return 'done'; if (q.s > t) return 'fut'; if (q.e >= t) return v > 0 ? 'part today' : 'today'; return v > 0 ? 'part' : 'miss'; };
        const ci = P.findIndex(q => q.e >= t);   // periode berjalan (atau berikutnya); -1 bila semua sudah lewat
        const dueI = done ? -1 : P.findIndex((q, i) => q.s <= t && q.e >= t && tots[i] < per);   // periode yang SEDANG berjalan dan belum penuh
        const due = dueI >= 0 ? { i: dueI, date: P[dueI].e, days: diffDays(t, P[dueI].e), need: per - tots[dueI] } : null;
        const ended = P.filter(q => q.e < t).length, expected = base + Math.min(need, per * ended);
        let streak = 0; for (let i = ci < 0 ? P.length - 1 : (tots[ci] >= per ? ci : ci - 1); i >= 0 && tots[i] >= per; i--) streak++;
        const remP = P.filter(q => q.e >= t).length, left = Math.max(0, p.target - bal), needPer = remP > 0 ? Math.ceil(left / remP) : left;
        return { start, P, n: P.length, per, base, tots, bal, done, late, stateOf, ci, due, expected, streak, left, needPer,
            doneNow: ci >= 0 && P[ci].s <= t && tots[ci] >= per, daysLeft: Math.max(0, diffDays(t, p.due) + 1), pct: Math.max(0, Math.min(100, Math.round(bal / p.target * 100))) };
    }
    const plabel = (p, s, i) => { const q = s.P[i]; return p.freq === 'daily' ? fmtDate(q.s) : p.freq === 'weekly' ? `Minggu ke-${i + 1} (${fmtDate(q.s, { day: 'numeric', month: 'short' })}–${fmtDate(q.e, { day: 'numeric', month: 'short' })})` : fmtDate(q.s, { month: 'long', year: 'numeric' }); };
    const dueText = d => d.days === 0 ? 'hari ini' : d.days === 1 ? 'besok' : d.days + ' hari lagi';
    // Periode yang belum penuh dan belum lewat (untuk pengingat HP, lihat notify.js): [{ id, name, freq, end, need, idx, n }]
    function remindables(t) {
        const out = [];
        D().pots.forEach(p => {
            if (p.remind === false) return; const s = schedule(p, t); if (!s || s.done) return;
            s.P.forEach((q, i) => { if (q.e >= t && s.tots[i] < s.per) out.push({ id: p.id, name: p.name, freq: p.freq, end: q.e, need: s.per - s.tots[i], idx: i, n: s.n }); });
        });
        return out;
    }

    // ---------- akun (saldo asli) ----------
    const ui = { open: new Set(), cur: 0, range: {} }, ACC_KEY = 'bygf.tbAcc', charts = {}, prevCU = {};
    const wallets = () => (window.App && App.UI && App.UI.SUB_WALLETS) || [];
    const accLabel = a => a === 'cash' ? '💵 Cash' : (w => w ? `${w.icon} ${w.label}` : '🪪 Saldo')(wallets().find(x => 'saldo:' + x.key === a));
    const balKnown = () => !!(window.App && App.UI && App.UI.getBalances);   // bila saldo akun tidak bisa dibaca, jangan memblokir setoran
    const accBal = a => { const b = balKnown() ? App.UI.getBalances() : null; return !b ? 0 : a === 'cash' ? b.cash : (b.sub[a.split(':')[1]] || 0); };
    const accOptions = (sel, none) => `${none ? '<option value="">Tanpa mengubah saldo</option>' : ''}<option value="cash"${sel === 'cash' ? ' selected' : ''}>💵 Cash / Tunai · ${fmtRp(accBal('cash'))}</option>${wallets().map(w => `<option value="saldo:${w.key}"${sel === 'saldo:' + w.key ? ' selected' : ''}>${w.icon} ${w.label} · ${fmtRp(accBal('saldo:' + w.key))}</option>`).join('')}`;
    const lastAcc = () => { try { return localStorage.getItem(ACC_KEY) || 'cash'; } catch (e) { return 'cash'; } };
    const rememberAcc = a => { try { if (a) localStorage.setItem(ACC_KEY, a); } catch (e) { /* abaikan */ } };
    const refreshBalances = () => { try { if (window.App && App.UI && App.UI.renderBalances) App.UI.renderBalances(); if (AppModules.has('home')) AppModules.refresh(['home']); } catch (e) { /* abaikan */ } };

    function normalize(raw) {
        const seen = new Set();
        const pots = arr(raw && raw.pots).filter(p => p && typeof p === 'object' && p.id && p.name && !seen.has(String(p.id)) && seen.add(String(p.id))).map(p => {
            const ids = new Set(), photo = Mx.safeImg(p.photo);
            return {
                id: String(p.id), name: String(p.name).slice(0, 40), icon: ICONS.includes(p.icon) ? p.icon : ICONS[0], photo: photo.length <= 200000 ? photo : '',
                target: Math.max(0, Math.round(Number(p.target) || 0)), due: isDate(p.due) ? p.due : '', created: isDate(p.created) ? p.created : today(),
                start: isDate(p.start) ? p.start : '', freq: FREQ[p.freq] ? p.freq : 'weekly', remind: p.remind !== false,
                entries: arr(p.entries).filter(e => e && Number.isFinite(Number(e.amount)) && Math.round(Number(e.amount)) !== 0 && isDate(e.date))
                    .map(e => ({ id: String(e.id || uid()), date: e.date, amount: Math.round(Number(e.amount)), note: String(e.note || '').slice(0, 80), acc: /^(cash|saldo:[a-z0-9]+)$/.test(e.acc || '') ? e.acc : '' }))
                    .filter(e => !ids.has(e.id) && ids.add(e.id))
            };
        });
        return { pots };
    }
    function validate(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['format data tidak valid'];
        const e = []; if (raw.pots != null && typeof raw.pots !== 'object') e.push('daftar tabungan tidak valid');
        arr(raw.pots).forEach((p, i) => { if (!p || typeof p !== 'object' || !p.name) e.push(`tabungan #${i + 1} tidak punya nama`); });
        return e.slice(0, 5);
    }

    // ---------- tampilan ----------
    const colorOf = i => COLORS[i % COLORS.length];
    function ringsSVG(pots) {
        let h = ''; pots.slice(0, 6).forEach((p, i) => {
            const r = 52 - i * 8, C = 2 * Math.PI * r, pct = p.target ? Math.max(0, Math.min(100, balance(p) / p.target * 100)) : 0, col = colorOf(i);
            h += `<g class="tbx-ring" data-act="goto" data-i="${i}" tabindex="0" role="button" aria-label="${esc(p.name)} ${Math.round(pct)}%"><title>${esc(p.name)} ${Math.round(pct)}%</title><circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-opacity=".18" stroke-width="6"/><circle class="tbx-pg" cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" style="stroke-dashoffset:${C}" data-off="${C * (1 - pct / 100)}" transform="rotate(-90 60 60)"/></g>`;
        });
        return `<svg viewBox="0 0 120 120" role="group" aria-label="Progres tiap tabungan">${h}</svg>`;
    }
    function chartHTML(p, s, idx) {
        const t = today(), r = ui.range[p.id] || 'all', totalD = Math.max(1, diffDays(s.start, p.due) + 1), need = Math.max(0, p.target - s.base);
        let x0 = s.start, x1 = p.due;
        if (r === '30') { const a = Mx.addDays(t, -30); x0 = a > s.start ? a : s.start; x1 = t < p.due ? t : p.due; if (x1 <= x0) x1 = Mx.addDays(x0, 1); }
        const days = Math.max(1, diffDays(x0, x1)), W = 600, H = 190, pl = 48, pr = 10, pt = 10, pb = 22, iw = W - pl - pr, ih = H - pt - pb;
        const X = i => pl + i / days * iw, Y = v => pt + ih - Math.max(0, Math.min(1, v / p.target)) * ih;
        const by = {}; p.entries.forEach(e => { by[e.date] = (by[e.date] || 0) + e.amount; });
        let cum = p.entries.reduce((a, e) => e.date < x0 ? a + e.amount : a, 0); const pts = [];
        for (let i = 0; i <= days; i++) { const d = Mx.addDays(x0, i); if (d <= t) cum += by[d] || 0; pts.push({ d, saved: d <= t ? cum : null, plan: s.base + need * Math.max(0, Math.min(1, (diffDays(s.start, d) + 1) / totalD)) }); }
        const sv = pts.filter(q => q.saved != null), col = colorOf(idx);
        const line = sv.map((q, i) => (i ? 'L' : 'M') + X(pts.indexOf(q)).toFixed(1) + ' ' + Y(q.saved).toFixed(1)).join('');
        const area = sv.length ? `${line}L${X(pts.indexOf(sv[sv.length - 1])).toFixed(1)} ${pt + ih}L${X(0)} ${pt + ih}Z` : '';
        const planL = pts.map((q, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q.plan).toFixed(1)).join(''), ti = diffDays(x0, t);
        charts[p.id] = { pts, W, H, pl, iw, days, X, Y };
        const grid = [0, .5, 1].map(f => { const y = Y(p.target * f); return `<line class="tbx-gl" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text class="tbx-tx" x="${pl - 6}" y="${y + 3}" text-anchor="end">${short(p.target * f)}</text>`; }).join('');
        return `<div class="tbx-chw" data-ch="${esc(p.id)}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik tabungan ${esc(p.name)} dibanding rencana">${grid}
          <text class="tbx-tx" x="${pl}" y="${H - 5}">${esc(fmtDate(x0, { day: 'numeric', month: 'short' }))}</text><text class="tbx-tx" x="${W - pr}" y="${H - 5}" text-anchor="end">${esc(fmtDate(x1, { day: 'numeric', month: 'short' }))}</text>
          <path d="${planL}" fill="none" class="tbx-plan"/>${area ? `<path d="${area}" fill="${col}" fill-opacity=".15"/>` : ''}<path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>
          ${ti >= 0 && ti <= days ? `<line class="tbx-today" x1="${X(ti)}" x2="${X(ti)}" y1="${pt}" y2="${pt + ih}"/>` : ''}<line class="tbx-cl" x1="0" x2="0" y1="${pt}" y2="${pt + ih}" style="display:none"/><circle class="tbx-cd" r="4" fill="${col}" style="display:none"/></svg><div class="tbx-tip" role="status"></div></div>`;
    }
    function periodGrid(p, s) {
        let h = '', lm = '';
        s.P.forEach((q, i) => {
            const st = s.stateOf(i), cls = st.split(' ')[0], v = s.tots[i];
            if (p.freq === 'daily') { const m = q.s.slice(0, 7); if (m !== lm) { lm = m; h += `<div class="tbx-mon">${esc(fmtDate(q.s, { month: 'long', year: 'numeric' }))}</div>`; } }
            const inner = p.freq === 'daily' ? `<span>${+q.s.slice(8)}</span>` : p.freq === 'weekly' ? `<span>M${i + 1}</span><small>${+q.s.slice(8)}/${+q.s.slice(5, 7)}</small>` : `<span>${esc(fmtDate(q.s, { month: 'short' }))}</span><small>${q.s.slice(2, 4)}</small>`;
            h += `<button type="button" class="tbx-dc ${st}${p.freq === 'daily' ? '' : ' w'}" data-act="pcell" data-id="${esc(p.id)}" data-pi="${i}"${cls === 'fut' ? ' disabled' : ''} title="${esc(plabel(p, s, i))}: ${v ? fmtRp(v) + ' / ' + fmtRp(s.per) : 'belum setor'}" aria-label="${esc(plabel(p, s, i))}: ${cls === 'done' ? 'sudah full' : v ? 'kurang' : cls === 'fut' ? 'belum tiba' : 'belum setor'}">${inner}</button>`;
        });
        return h;
    }
    function potHTML(p, i, s) {
        const t = today(), bal = balance(p), open = ui.open.has(p.id), pct = p.target ? Math.max(0, Math.min(100, Math.round(bal / p.target * 100))) : 0, unit = FREQ[p.freq][1];
        const hist = p.entries.slice().sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 60).map(e => `<div class="tb-ent"><div class="tb-ent-d"><b>${esc(e.note || (e.amount > 0 ? 'Setor' : 'Tarik'))}</b><span class="mx-muted mx-xs">${fmtDate(e.date)}${e.acc ? ` · ${e.amount > 0 ? 'dari' : 'ke'} ${esc(accLabel(e.acc))}` : ''}</span></div><span class="tb-amt ${e.amount > 0 ? 'in' : 'out'}">${e.amount > 0 ? '+' : '−'}${fmtRp(Math.abs(e.amount))}</span>${e.acc ? '' : `<button type="button" class="mx-icon" data-act="linkent" data-id="${esc(p.id)}" data-eid="${esc(e.id)}" aria-label="Hubungkan ke akun" title="Hubungkan ke akun agar saldo ikut berubah">🔗</button>`}<button type="button" class="mx-icon" data-act="delent" data-id="${esc(p.id)}" data-eid="${esc(e.id)}" aria-label="Hapus catatan">🗑</button></div>`).join('');
        const photo = Mx.safeImg(p.photo), badge = s ? (s.done ? 'Selesai' : s.late ? 'Lewat batas' : s.daysLeft + ' hari lagi') : (p.due ? fmtDate(p.due, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
        let body = '';
        if (s) {
            let st, tone;
            if (s.done) { st = '🎉 Target tercapai! Selamat.'; tone = 'done'; }
            else if (s.late) { st = `⏰ Lewat ${diffDays(p.due, t)} hari dari tanggal batas. Kurang ${fmtRp(s.left)}.`; tone = 'bad'; }
            else if (bal >= s.expected) { st = s.expected > s.base ? `✅ Sesuai jalur (lebih ${fmtRp(bal - s.expected)} dari rencana).` : '✅ Baru mulai, semangat!'; tone = 'ok'; }
            else { st = `⚠️ Tertinggal ${fmtRp(s.expected - bal)} dari rencana. Perlu ±${fmtRp(s.needPer)}/${unit} sisa waktu.`; tone = s.expected - bal > s.per * 2 ? 'bad' : 'warn'; }
            const dueTone = s.due ? (s.due.days <= 1 ? 'bad' : s.due.days <= 3 ? 'warn' : '') : '';
            const dueH = s.due ? `<div class="tbx-due ${dueTone}">📅 Setor ${FREQ[p.freq][0].toLowerCase()} berikutnya: ${esc(fmtDate(s.due.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${dueText(s.due)}${s.due.days <= 3 ? ' ⚠️' : ''} · kurang ${fmtRp(s.due.need)}</div>` : (s.doneNow && !s.done ? `<div class="tbx-due ok">✔ Setoran ${unit} ini sudah full. Mantap!</div>` : '');
            const r = ui.range[p.id] || 'all';
            body = `<div class="tbx-meta"><div><span>TARGET / ${unit.toUpperCase()}</span><b>${fmtRp(s.per)}</b></div><div><span>SISA</span><b>${fmtRp(s.left)}</b></div><div><span>BERUNTUN 🔥</span><b>${s.streak} ${unit}</b></div></div>${dueH}<div class="tb-plan ${tone}"><span>${esc(st)}</span></div>`;
            body += `@@ACT@@<div class="tbx-rem"><label><input type="checkbox" data-chg="remind" data-id="${esc(p.id)}"${p.remind !== false ? ' checked' : ''}> 🔔 Ingatkan setoran</label><small class="mx-muted">${p.freq === 'daily' ? 'Tiap hari' : p.freq === 'weekly' ? 'H-1 & hari-H' : 'H-3, H-1 & hari-H'} · jam & mode di Setelan › Notifikasi</small></div>
              <div class="tbx-lbl"><span>Grafik vs rencana</span><span class="tbx-seg"><button type="button" class="${r === 'all' ? 'on' : ''}" data-act="range" data-id="${esc(p.id)}" data-r="all">Semua</button><button type="button" class="${r === '30' ? 'on' : ''}" data-act="range" data-id="${esc(p.id)}" data-r="30">30 hari</button></span></div>${chartHTML(p, s, i)}
              <div class="tbx-lbl"><span>Kalender setoran (${FREQ[p.freq][0].toLowerCase()})</span><span class="mx-muted mx-xs">ketuk untuk setor</span></div><div class="tbx-days" role="group" aria-label="Kalender setoran ${esc(p.name)}">${periodGrid(p, s)}</div>
              <div class="tbx-legend"><span><i class="ok"></i>Full (dicoret)</span><span><i class="warn"></i>Kurang</span><span><i class="bad"></i>Terlewat</span><span><i class="fut"></i>Belum tiba</span></div>`;
        } else {
            const pl = plan(p, t);
            body = `${pl ? `<div class="tb-plan ${pl.tone}">${pl.lines.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}@@ACT@@<p class="mx-muted mx-xs">${p.target ? 'Isi tanggal batas lewat ✎ untuk membuka target per periode, kalender setoran, dan pengingat.' : 'Isi target dan tanggal batas lewat ✎ untuk membuka target per periode, kalender setoran, dan pengingat.'}</p>`;
        }
        const quickAmt = s && !s.done && !s.late && s.ci >= 0 && s.P[s.ci].s <= t && s.tots[s.ci] < s.per ? s.per - s.tots[s.ci] : 0;
        const act = `<div class="mx-row tbx-act"><button type="button" class="mx-btn mx-btn-primary mx-btn-sm" data-act="setor" data-id="${esc(p.id)}">+ Setor</button>${quickAmt ? `<button type="button" class="mx-btn mx-btn-sm" data-act="quick" data-id="${esc(p.id)}" data-v="${quickAmt}">Setor ${fmtRp(quickAmt)} (genapi ${unit} ini)</button>` : ''}<button type="button" class="mx-btn mx-btn-sm" data-act="tarik" data-id="${esc(p.id)}"${bal > 0 ? '' : ' disabled'}>− Tarik</button></div>`;
        return `<article class="mx-card tb-pot" data-pot="${esc(p.id)}"><div class="tbx-photo">${photo ? `<img src="${esc(photo)}" alt="Foto ${esc(p.name)}" loading="lazy">` : `<span aria-hidden="true">${p.icon}</span>`}<span class="tbx-fq">${FREQ[p.freq][0]}</span>${badge ? `<span class="tbx-tag${s && s.done ? ' ok' : ''}">${esc(badge)}</span>` : ''}</div>
        <div class="tb-top"><span class="tb-ic" aria-hidden="true">${p.icon}</span><div class="tb-nm"><b>${esc(p.name)}</b><span class="mx-muted mx-xs">${p.target ? `Target ${fmtRp(p.target)}${p.due ? ' · batas ' + fmtDate(p.due, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}` : 'Tanpa target'}</span></div><button type="button" class="mx-icon" data-act="editpot" data-id="${esc(p.id)}" aria-label="Ubah ${esc(p.name)}">✎</button></div>
        <div class="tb-bal">${fmtRp(bal)}${p.target ? ` <span class="tbx-of">/ ${fmtRp(p.target)} (${pct}%)</span>` : ''}</div>${p.target ? `<div class="mx-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>` : ''}
        ${body.replace('@@ACT@@', () => act)}
        <div class="mx-row" style="margin-top:.7rem"><button type="button" class="mx-btn mx-btn-sm tb-hist" data-act="hist" data-id="${esc(p.id)}" aria-expanded="${open}">Riwayat (${p.entries.length}) ${open ? '▴' : '▾'}</button></div>
        ${open ? `<div class="tb-hl">${hist || '<p class="mx-muted mx-xs">Belum ada catatan.</p>'}</div>` : ''}</article>`;
    }
    function countUp(el) {
        const to = +el.dataset.cu, k = el.dataset.k, from = prevCU[k] != null ? prevCU[k] : 0; prevCU[k] = to;
        const f = v => el.dataset.money ? fmtRp(v) : Math.round(v) + (el.dataset.suf || '');
        if (reduced() || from === to) { el.textContent = f(to); return; }
        const t0 = performance.now(); (function st(n) { const q = Math.min(1, (n - t0) / 700), e = 1 - Math.pow(1 - q, 3); el.textContent = f(from + (to - from) * e); if (q < 1) requestAnimationFrame(st); })(t0);
    }
    function bindChart(w) {
        const d = charts[w.dataset.ch]; if (!d) return; const svg = w.querySelector('svg'), tip = w.querySelector('.tbx-tip'), cl = svg.querySelector('.tbx-cl'), cd = svg.querySelector('.tbx-cd');
        const mv = e => {
            const r = svg.getBoundingClientRect(); if (!r.width) return; const px = (e.clientX - r.left) / r.width * d.W; let i = Math.round((px - d.pl) / d.iw * d.days); i = Math.max(0, Math.min(d.days, i));
            const q = d.pts[i], x = d.X(i); cl.setAttribute('x1', x); cl.setAttribute('x2', x); cl.style.display = '';
            if (q.saved != null) { cd.setAttribute('cx', x); cd.setAttribute('cy', d.Y(q.saved)); cd.style.display = ''; } else cd.style.display = 'none';
            tip.innerHTML = `<b>${esc(fmtDate(q.d))}</b><br>Terkumpul: ${q.saved != null ? fmtRp(q.saved) : '—'}<br>Rencana: ${fmtRp(q.plan)}`; tip.style.display = 'block';
            tip.style.left = Math.max(60, Math.min(r.width - 60, x / d.W * r.width)) + 'px'; tip.style.top = (d.Y(q.saved != null ? q.saved : q.plan) / d.H * r.height) + 'px';
        };
        const lv = () => { tip.style.display = 'none'; cl.style.display = 'none'; cd.style.display = 'none'; };
        svg.addEventListener('pointermove', mv); svg.addEventListener('pointerdown', mv); svg.addEventListener('pointerleave', lv);
    }
    function mark() {
        const r = root(); if (!r) return;
        r.querySelectorAll('.tbx-chip').forEach((c, i) => { c.classList.toggle('on', i === ui.cur); c.setAttribute('aria-selected', i === ui.cur); });
        r.querySelectorAll('.tbx-dot').forEach((c, i) => c.classList.toggle('on', i === ui.cur));
    }
    function go(i, scroll) {
        const car = document.getElementById('tbCar'); if (!car) return; ui.cur = Math.max(0, Math.min(D().pots.length - 1, i));
        car.scrollTo({ left: ui.cur * car.clientWidth, behavior: reduced() ? 'auto' : 'smooth' }); mark();
        if (scroll) car.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    }
    function render() {
        const r = root(); if (!r) return; const S = D(), t = today(), head = `<div class="mx-head"><div><h2>🐷 Tabungan</h2></div><button type="button" class="mx-btn mx-btn-primary" data-act="addpot">+ Tabungan</button></div>`;
        if (!S.pots.length) { r.innerHTML = `${head}<div class="mx-card">${Mx.empty('🐷', 'Belum ada tabungan', 'Ketuk + Tabungan untuk membuat yang pertama. Satu tabungan untuk satu barang.')}</div>`; return; }
        if (ui.cur >= S.pots.length) ui.cur = S.pots.length - 1;
        const sc = S.pots.map(p => schedule(p, t)), tgt = S.pots.reduce((a, p) => a + p.target, 0), sv = total();
        const pct = tgt ? Math.max(0, Math.min(100, Math.round(S.pots.reduce((a, p) => a + (p.target ? Math.min(balance(p), p.target) : 0), 0) / tgt * 100))) : 0;
        const dueNow = sc.map((s, i) => ({ s, i })).filter(x => x.s && x.s.due && x.s.due.days <= 3).sort((a, b) => a.s.due.days - b.s.due.days);
        const fullN = sc.filter(s => s && s.doneNow && !s.done).length, doneN = S.pots.filter(p => p.target && balance(p) >= p.target).length;
        const banner = dueNow.length ? `<section class="mx-card tbx-banner" aria-live="polite"><h3>🔔 Perlu disetor (${dueNow.length})</h3>${dueNow.map(({ s, i }) => `<div class="tbx-dr"><div class="tbx-dm"><b>${esc(S.pots[i].name)}</b><small class="${s.due.days <= 1 ? 'bad' : 'warn'}">Jatuh tempo ${dueText(s.due)} · kurang ${fmtRp(s.due.need)}</small></div><button type="button" class="mx-btn mx-btn-primary mx-btn-sm" data-act="bsetor" data-id="${esc(S.pots[i].id)}">Setor</button></div>`).join('')}</section>` : '';
        const many = S.pots.length > 1;
        r.innerHTML = `${head}${banner}
        <section class="mx-card tbx-sum"><div class="tbx-rings">${ringsSVG(S.pots)}<div class="tbx-ct"><b data-cu="${pct}" data-k="pct" data-suf="%">${pct}%</b><span>TERKUMPUL</span></div></div>
          <div class="tbx-right"><div class="tbx-stats">
            <button type="button" class="tbx-stat" data-act="stat" data-s="sv"><span>Total tabungan</span><b data-cu="${sv}" data-k="sv" data-money="1">${fmtRp(sv)}</b></button>
            <button type="button" class="tbx-stat" data-act="stat" data-s="tgt"><span>Total target</span><b data-cu="${tgt}" data-k="tgt" data-money="1">${fmtRp(tgt)}</b></button>
            <button type="button" class="tbx-stat" data-act="stat" data-s="due"><span>Perlu disetor</span><b>${dueNow.length} tabungan</b></button>
            <button type="button" class="tbx-stat" data-act="stat" data-s="full"><span>Full periode ini</span><b>${fullN} / ${S.pots.length}</b></button></div>
            <div class="tbx-lg">${S.pots.slice(0, 6).map((p, i) => `<button type="button" class="tbx-lgb" data-act="goto" data-i="${i}"><i style="background:${colorOf(i)}"></i>${esc(p.name)} ${p.target ? Math.max(0, Math.min(100, Math.round(balance(p) / p.target * 100))) + '%' : ''}</button>`).join('')}</div>
            <span class="tb-chip">Tidak dihitung di total saldo${doneN ? ` · ${doneN} tercapai` : ''}</span></div></section>
        ${many ? `<div class="tbx-chips" role="tablist" aria-label="Pilih tabungan">${S.pots.map((p, i) => `<button type="button" class="tbx-chip${i === ui.cur ? ' on' : ''}" role="tab" aria-selected="${i === ui.cur}" data-act="goto" data-i="${i}">${Mx.safeImg(p.photo) ? `<img src="${esc(Mx.safeImg(p.photo))}" alt="" loading="lazy">` : `<span class="th" aria-hidden="true">${p.icon}</span>`}${esc(p.name)}</button>`).join('')}</div>` : ''}
        <div class="tbx-car" id="tbCar">${S.pots.map((p, i) => `<div class="tbx-slide">${potHTML(p, i, sc[i])}</div>`).join('')}</div>
        ${many ? `<div class="tbx-nav"><button type="button" class="mx-btn mx-btn-sm" data-act="prev" aria-label="Tabungan sebelumnya">‹</button><span>${S.pots.map((p, i) => `<button type="button" class="tbx-dot${i === ui.cur ? ' on' : ''}" data-act="goto" data-i="${i}" aria-label="Tabungan ${i + 1}: ${esc(p.name)}"></button>`).join(' ')}</span><button type="button" class="mx-btn mx-btn-sm" data-act="next" aria-label="Tabungan berikutnya">›</button></div>` : ''}`;
        const car = document.getElementById('tbCar'); car.scrollLeft = ui.cur * car.clientWidth; requestAnimationFrame(() => { car.scrollLeft = ui.cur * car.clientWidth; });
        let tm; car.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { const i = Math.round(car.scrollLeft / (car.clientWidth || 1)); if (i !== ui.cur && i >= 0 && i < S.pots.length) { ui.cur = i; mark(); } }, 80); });
        requestAnimationFrame(() => r.querySelectorAll('.tbx-pg').forEach(c => { c.style.strokeDashoffset = c.dataset.off; }));
        r.querySelectorAll('[data-cu]').forEach(countUp); r.querySelectorAll('.tbx-chw').forEach(bindChart);
    }

    // ---------- form ----------
    const moneyIn = (id, name, val, ph) => `<input id="${id}" name="${name}" class="mx-input" inputmode="numeric" autocomplete="off" placeholder="${ph || '0'}" value="${val ? Number(val).toLocaleString('id-ID') : ''}">`;
    const wireMoney = f => f.querySelectorAll('input[inputmode="numeric"]').forEach(i => i.addEventListener('input', () => { const v = i.value.replace(/\D/g, ''); i.value = v ? parseInt(v, 10).toLocaleString('id-ID') : ''; }));
    function potForm(p) {
        const isNew = !p, ic = p ? p.icon : ICONS[0], t = today();
        Mx.modal({
            title: isNew ? 'Tabungan baru' : 'Ubah tabungan', size: 420,
            body: `<form novalidate><div class="mx-field"><label>Foto barang</label>${Mx.imageFieldHTML('tbPhoto', p ? p.photo : '')}</div>
            <div class="mx-field"><label for="tbName">Nama barang / tujuan</label><input id="tbName" name="name" class="mx-input" maxlength="40" value="${esc(p ? p.name : '')}" placeholder="mis. Laptop baru"></div>
            <div class="mx-field"><label>Ikon</label><div class="mx-chips" data-icons>${ICONS.map(i => `<button type="button" class="mx-chip${i === ic ? ' on' : ''}" data-icon="${i}" aria-pressed="${i === ic}">${i}</button>`).join('')}</div></div>
            ${isNew ? `<div class="mx-field"><label for="tbInit">Saldo awal (opsional)</label>${moneyIn('tbInit', 'init', 0)}</div><div class="mx-field"><label for="tbInitAcc">Ambil saldo awal dari</label><select id="tbInitAcc" name="initacc" class="mx-input">${accOptions('', true)}</select></div>` : ''}
            <div class="mx-field"><label for="tbTarget">Target total</label>${moneyIn('tbTarget', 'target', p ? p.target : 0, '8.000.000')}</div>
            <div class="mx-field"><label>Setor setiap</label><div class="mx-chips" data-freqs>${Object.keys(FREQ).map(k => `<button type="button" class="mx-chip${k === (p ? p.freq : 'weekly') ? ' on' : ''}" data-freq="${k}" aria-pressed="${k === (p ? p.freq : 'weekly')}">${FREQ[k][0]}</button>`).join('')}</div></div>
            <div class="mx-two"><div class="mx-field"><label for="tbStart">Mulai menabung</label><input id="tbStart" name="start" type="date" class="mx-input" value="${p ? startOf(p) : t}"></div>
            <div class="mx-field"><label for="tbDue">Batas tanggal terkumpul</label><input id="tbDue" name="due" type="date" class="mx-input" value="${p ? p.due : Mx.addDays(t, 90)}"></div></div>
            <p class="tbx-hint" data-hint></p>
            <label class="tbx-chk"><input type="checkbox" name="remind"${!p || p.remind !== false ? ' checked' : ''}> 🔔 Ingatkan setoran (H-3, H-1, hari-H seperti tagihan)</label>
            <p class="mx-err" data-err hidden></p>
            <div class="mx-foot">${isNew ? '' : '<button type="button" class="mx-btn mx-btn-danger" data-del>Hapus</button>'}<button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Simpan</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'), hint = f.querySelector('[data-hint]'); let icon = ic, freq = p ? p.freq : 'weekly'; wireMoney(f);
                const getPhoto = Mx.bindImageField(api.body);
                const upd = () => {
                    const tg = parseRp(f.elements.target.value), s = f.elements.start.value, d = f.elements.due.value, init = isNew ? parseRp(f.elements.init.value) : (p ? initial(p) : 0);
                    if (tg > 0 && isDate(s) && isDate(d)) { const P = periodsOf(s, d, freq); hint.textContent = P ? `Target per ${FREQ[freq][1]}: ${fmtRp(perOf(Math.max(0, tg - init), P.length))} (${P.length} ${FREQ[freq][1]})` : (s > d ? 'Tanggal batas harus setelah tanggal mulai.' : `Rentang terlalu panjang untuk setoran ${FREQ[freq][0].toLowerCase()}. Pilih periode yang lebih besar.`); }
                    else hint.textContent = 'Isi target dan tanggal untuk melihat target per periode.';
                };
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.querySelector('[data-icons]').addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (!b) return; icon = b.dataset.icon; f.querySelectorAll('[data-icon]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
                f.querySelector('[data-freqs]').addEventListener('click', e => { const b = e.target.closest('[data-freq]'); if (!b) return; freq = b.dataset.freq; f.querySelectorAll('[data-freq]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); upd(); });
                ['target', 'start', 'due', 'init'].forEach(n => { if (f.elements[n]) f.elements[n].addEventListener('input', upd); }); upd();
                const del = f.querySelector('[data-del]');
                if (del) del.addEventListener('click', async () => {
                    if (!(await Mx.confirm(`Hapus tabungan "${p.name}" beserta ${p.entries.length} catatannya? Saldo ${fmtRp(balance(p))} ikut hilang${p.entries.some(e => e.acc) ? ', dan saldo akun yang terkait dikembalikan seperti sebelum tabungan ini' : ''}.`))) return;
                    D().pots = D().pots.filter(x => x.id !== p.id); ui.open.delete(p.id); save(); api.close(); render(); refreshBalances(); Mx.toast('Tabungan dihapus');
                });
                f.addEventListener('submit', e => {
                    e.preventDefault(); const name = f.elements.name.value.trim(), target = parseRp(f.elements.target.value), due = f.elements.due.value, start = f.elements.start.value, fail = m => { err.textContent = m; err.hidden = false; };
                    if (!name) return fail('Nama wajib diisi');
                    if (due && !isDate(due)) return fail('Tanggal target tidak valid');
                    if (due && target > 0) { if (!isDate(start)) return fail('Tanggal mulai tidak valid'); if (start > due) return fail('Batas tanggal harus setelah tanggal mulai'); if (!periodsOf(start, due, freq)) return fail(`Rentang terlalu panjang untuk setoran ${FREQ[freq][0].toLowerCase()}. Pilih periode yang lebih besar.`); }
                    const photo = getPhoto(), remind = f.elements.remind.checked;
                    if (isNew) {
                        const init = parseRp(f.elements.init.value), np = { id: uid(), name, icon, photo, target, due: target ? due : '', start: isDate(start) ? start : '', freq, remind, created: today(), entries: [] };
                        if (init > 0) { const acc = f.elements.initacc.value; np.entries.push({ id: uid(), date: today(), amount: init, note: 'Saldo awal', acc }); rememberAcc(acc); }
                        D().pots.push(np); ui.cur = D().pots.length - 1;
                    } else { const q = byId(D().pots, p.id); if (!q) return api.close(); Object.assign(q, { name, icon, photo, target, due: target ? due : '', start: isDate(start) ? start : '', freq, remind }); }
                    save(); api.close(); render(); refreshBalances(); Mx.toast('Tabungan disimpan');
                });
                setTimeout(() => f.elements.name.focus(), 30);
            }
        });
    }
    // dir: 1 = setor (WAJIB pilih akun, tidak boleh melebihi saldo akun), -1 = tarik. opt = { amount, date } untuk isian awal.
    function moveForm(p, dir, opt = {}) {
        const s = schedule(p, today()), pre = opt.amount > 0 ? Number(opt.amount).toLocaleString('id-ID') : '', date0 = isDate(opt.date) ? opt.date : today();
        Mx.modal({
            title: `${dir > 0 ? 'Setor ke' : 'Tarik dari'} ${p.name}`, size: 400,
            body: `<form novalidate>${dir > 0 && s ? `<p class="mx-muted mx-xs" style="margin-top:0">Target ${FREQ[p.freq][1]}an ${fmtRp(s.per)} · sisa ${fmtRp(s.left)}</p>` : ''}<div class="mx-field"><label for="tbAmt">Jumlah</label><div class="tbx-mi"><span>Rp</span>${moneyIn('tbAmt', 'amt', 0, s && dir > 0 ? Number(s.per).toLocaleString('id-ID') : '0').replace('value=""', `value="${pre}"`)}</div></div>
            <div class="mx-field"><label for="tbAcc">${dir > 0 ? 'Ambil dari akun (saldo akun berkurang)' : 'Kembalikan ke akun'}</label><select id="tbAcc" name="acc" class="mx-input">${accOptions(lastAcc(), false)}</select><span class="mx-xs" data-hint></span></div>
            <div class="mx-two"><div class="mx-field"><label for="tbDate">Tanggal</label><input id="tbDate" name="date" type="date" class="mx-input" min="${dir > 0 ? startOf(p) : ''}" max="${today()}" value="${date0}"></div>
            <div class="mx-field"><label for="tbNote">Catatan</label><input id="tbNote" name="note" class="mx-input" maxlength="80" placeholder="opsional"></div></div>
            ${dir > 0 ? '<p class="tbx-hint" data-ph></p>' : `<p class="mx-muted mx-xs">Saldo tersedia ${fmtRp(balance(p))}</p>`}<p class="mx-err" data-err hidden></p>
            <div class="mx-foot"><button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">${dir > 0 ? 'Setor' : 'Tarik'}</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'), hint = f.querySelector('[data-hint]'), ph = f.querySelector('[data-ph]'); wireMoney(f);
                const upd = () => {
                    const a = f.elements.acc.value, need = parseRp(f.elements.amt.value), low = dir > 0 && balKnown() && need > accBal(a);
                    hint.textContent = low ? `⛔ Saldo akun kurang ${fmtRp(need - accBal(a))}. Kurangi jumlah atau pilih akun lain.` : `Saldo akun: ${fmtRp(accBal(a))}${need > 0 ? ` → ${fmtRp(accBal(a) - dir * need)}` : ''}`; hint.style.color = low ? 'var(--danger)' : 'var(--text-muted)';
                    if (ph) { const cc = schedule(p, today()), d = f.elements.date.value, i = cc ? cc.P.findIndex(q => d >= q.s && d <= q.e) : -1; if (cc && i >= 0) { const tot = cc.tots[i]; ph.className = 'tbx-hint' + (tot + need >= cc.per ? ' ok' : ''); ph.textContent = `${plabel(p, cc, i)}: ${fmtRp(tot)} → ${fmtRp(tot + need)} dari ${fmtRp(cc.per)}${tot + need >= cc.per ? ' ✔ akan dicoret' : ''}`; } else { ph.className = 'tbx-hint'; ph.textContent = ''; } }
                };
                ['change', 'input'].forEach(ev => { f.elements.acc.addEventListener(ev, upd); f.elements.amt.addEventListener(ev, upd); f.elements.date.addEventListener(ev, upd); }); upd();
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.addEventListener('submit', e => {
                    e.preventDefault(); const amt = parseRp(f.elements.amt.value), date = f.elements.date.value, q = byId(D().pots, p.id), fail = m => { err.textContent = m; err.hidden = false; };
                    if (!q) return api.close(); if (amt <= 0) return fail('Isi jumlah lebih dari 0'); if (!isDate(date)) return fail('Tanggal tidak valid'); if (date > today()) return fail('Tanggal tidak boleh di masa depan');
                    const acc = f.elements.acc.value; if (!acc) return fail('Pilih akun asal uangnya');
                    if (dir < 0 && amt > balance(q)) return fail('Melebihi saldo tabungan');
                    if (dir > 0 && balKnown() && amt > accBal(acc)) return fail(`Saldo ${accLabel(acc)} tidak cukup (tersedia ${fmtRp(accBal(acc))}). Setoran harus memakai saldo asli.`);
                    const before = schedule(q, today()), idx = before ? before.P.findIndex(x => date >= x.s && date <= x.e) : -1, was = idx >= 0 && before.tots[idx] >= before.per, wasDone = before ? before.done : false;
                    q.entries.push({ id: uid(), date, amount: dir * amt, note: f.elements.note.value.trim().slice(0, 80), acc }); rememberAcc(acc);
                    save(); api.close(); render(); refreshBalances();
                    const after = schedule(q, today()), now = dir > 0 && after && idx >= 0 && after.tots[idx] >= after.per;
                    Mx.toast(`${dir > 0 ? 'Setoran dicatat' : 'Penarikan dicatat'} · saldo ${accLabel(acc)} ${dir > 0 ? 'berkurang' : 'bertambah'} ${fmtRp(amt)} (kini ${fmtRp(accBal(acc))})`);
                    if (dir > 0 && after && after.done && !wasDone) { if (window.BYFun && BYFun.confetti) BYFun.confetti(160); Mx.toast(`🎉 Target "${q.name}" tercapai!`); }
                    else if (now && !was) { if (window.BYFun && BYFun.confetti) BYFun.confetti(110); Mx.toast(`✔ ${FREQ[q.freq][0]} ini dicoret, target tercapai!`); }
                });
                setTimeout(() => f.elements.amt.focus(), 30);
            }
        });
    }

    const acts = {
        addpot: () => potForm(null),
        editpot: el => { const p = byId(D().pots, el.dataset.id); if (p) potForm(p); },
        setor: el => { const p = byId(D().pots, el.dataset.id); if (p) moveForm(p, 1); },
        bsetor: el => { const p = byId(D().pots, el.dataset.id), s = p && schedule(p, today()); if (p) { ui.cur = D().pots.indexOf(p); go(ui.cur); moveForm(p, 1, { amount: s && s.due ? s.due.need : 0 }); } },
        quick: el => { const p = byId(D().pots, el.dataset.id); if (p) moveForm(p, 1, { amount: +el.dataset.v }); },   // tetap lewat form: akun & saldo terlihat, tidak setor diam-diam
        tarik: el => { const p = byId(D().pots, el.dataset.id); if (p) moveForm(p, -1); },
        pcell: el => {
            const p = byId(D().pots, el.dataset.id), s = p && schedule(p, today()); if (!s) return; const i = +el.dataset.pi, q = s.P[i]; if (!q) return;
            const t = today(), d = t < q.s ? q.s : (t > q.e ? q.e : t); moveForm(p, 1, { amount: s.tots[i] < s.per ? s.per - s.tots[i] : 0, date: d <= t ? d : t });
        },
        range: el => { ui.range[el.dataset.id] = el.dataset.r; render(); },
        hist: el => { const id = el.dataset.id; if (ui.open.has(id)) ui.open.delete(id); else ui.open.add(id); render(); },
        goto: el => go(+el.dataset.i, el.closest('.tbx-sum') !== null),
        prev: () => go(ui.cur - 1), next: () => go(ui.cur + 1),
        stat: el => {
            const S = D(), t = today(), sc = S.pots.map(p => schedule(p, t)), k = el.dataset.s;
            if (k === 'due') { const i = sc.findIndex(s => s && s.due && s.due.days <= 3); i >= 0 ? go(i, true) : Mx.toast('Tidak ada setoran yang mendesak 👍', 'info'); }
            else if (k === 'full') { const n = S.pots.filter((p, i) => sc[i] && sc[i].doneNow && !sc[i].done).map(p => p.name); Mx.toast(n.length ? '✔ Full periode ini: ' + n.join(', ') : 'Belum ada tabungan yang full periode ini', 'info'); }
            else if (k === 'sv') Mx.toast(S.pots.map(p => `${p.name} ${fmtRp(balance(p))}`).join(' · '), 'info');
            else Mx.toast(S.pots.map(p => `${p.name} ${fmtRp(p.target)}`).join(' · '), 'info');
        },
        linkent: el => {   // catatan lama tanpa akun: pilih akun supaya saldonya ikut berubah
            const p = byId(D().pots, el.dataset.id); if (!p) return; const e = p.entries.find(x => x.id === el.dataset.eid); if (!e) return;
            Mx.modal({ title: 'Hubungkan ke akun', size: 360,
                body: `<form novalidate><p class="mx-muted mx-xs">${e.amount > 0 ? 'Setoran' : 'Penarikan'} ${esc(fmtRp(Math.abs(e.amount)))} (${esc(fmtDate(e.date))}) belum terhubung ke akun, jadi saldo Cash/dompet belum berubah. Pilih akunnya agar saldo ikut ${e.amount > 0 ? 'berkurang' : 'bertambah'}.</p>
                <div class="mx-field"><label for="tbLinkAcc">${e.amount > 0 ? 'Diambil dari akun' : 'Dikembalikan ke akun'}</label><select id="tbLinkAcc" name="acc" class="mx-input">${accOptions(lastAcc(), false)}</select></div>
                <div class="mx-foot"><button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Hubungkan</button></div></form>`,
                onMount: api => { const f = api.body.querySelector('form'); f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                    f.addEventListener('submit', ev => { ev.preventDefault(); const q = byId(D().pots, p.id), x = q && q.entries.find(y => y.id === e.id); if (!x) return api.close(); x.acc = f.elements.acc.value; rememberAcc(x.acc); save(); api.close(); render(); refreshBalances(); Mx.toast(`Terhubung · saldo ${accLabel(x.acc)} ${x.amount > 0 ? 'berkurang' : 'bertambah'} ${fmtRp(Math.abs(x.amount))}`); }); } });
        },
        delent: async el => {
            const p = byId(D().pots, el.dataset.id); if (!p) return; const e = p.entries.find(x => x.id === el.dataset.eid); if (!e) return;
            if (balance(p) - e.amount < 0) return Mx.toast('Tidak bisa dihapus: saldo akan minus. Hapus catatan penarikan dulu.', 'error');
            if (!(await Mx.confirm(`Hapus catatan ${e.amount > 0 ? 'setor' : 'tarik'} ${fmtRp(Math.abs(e.amount))}?${e.acc ? ` Saldo ${accLabel(e.acc)} ikut ${e.amount > 0 ? 'bertambah' : 'berkurang'} kembali.` : ''}`))) return;
            p.entries = p.entries.filter(x => x.id !== e.id); save(); render(); refreshBalances();
        }
    };
    const hl = i => document.querySelectorAll('#view-' + VIEW + ' .tbx-ring').forEach((el, k) => { el.style.opacity = (i < 0 || k === i) ? 1 : .25; });
    const onChange = e => {
        const el = e.target.closest && e.target.closest('[data-chg="remind"]'); if (!el) return; const p = byId(D().pots, el.dataset.id); if (!p) return;
        p.remind = el.checked; save(); render(); Mx.toast(p.remind ? `Pengingat ${p.name} aktif` : `Pengingat ${p.name} dimatikan`, 'info');
    };

    AppModules.register(KEY, {
        label: 'Tabungan', views: [VIEW], normalize, validate,
        onChange() { refreshBalances(); },
        moves() { const o = []; D().pots.forEach(p => p.entries.forEach(e => { if (e.acc) o.push({ acc: e.acc, delta: -e.amount }); })); return o; },
        init() {
            const r = root(); if (!r) return; Mx.delegate(r, acts, { change: onChange });
            r.addEventListener('mouseover', e => { const g = e.target.closest('.tbx-ring'); if (g) hl(+g.dataset.i); });
            r.addEventListener('mouseout', e => { if (e.target.closest('.tbx-ring')) hl(-1); });
            r.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('.tbx-ring'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(+g.dataset.i, true); } });
        },
        show() { render(); },
        refresh() { const r = root(); if (r && r.classList.contains('active') && !(document.activeElement && r.contains(document.activeElement))) render(); },
        isBusy() { return !!document.querySelector('.mx-overlay'); },
        plan: (p, t) => plan(p, t || today()),
        schedule: (p, t) => schedule(p, t || today()),
        periodsOf,
        remindables: t => remindables(t || today()),
        summary: () => ({ total: total(), count: D().pots.length })
    });
})();
