/* ==========================================================================
   MODUL TAGIHAN RUTIN (Keuangan › Kelola › 🧾 Tagihan Rutin)
   Tagihan bulanan yang nominalnya BERBEDA tiap bulan: listrik, PDAM, WiFi, gas, dll.
   Alur: diingatkan menjelang jatuh tempo → user mengisi nominal asli saat membayar → tercatat sebagai PENGELUARAN
   (App.State.transactions, kategori 'lainnya', _source 'bill') sehingga saldo akun yang dipilih benar-benar berkurang.
   Data: AppModules 'bills' = { items: [{ id, name, icon, due (1–31), acc, remind, created, pays: { 'YYYY-MM': { amount, date, acc, txId, img } } }] }
   - due = tanggal jatuh tempo tiap bulan; bulan pendek memakai tanggal terakhir bulan itu.
   - Pembayaran = satu transaksi pengeluaran. SUMBER KEBENARAN nominal/tanggal adalah transaksinya: bila transaksi diubah atau dihapus
     dari Riwayat, tagihan mengikuti (dihapus → kembali "belum dibayar"). Rekam pays hanya menyimpan penghubung + bukti.
   - Bukti (img) = screenshot pembayaran dari galeri (dikompres seperti Lemari) atau URL. Opsional, bisa ditambah belakangan.
   - remind kosong = true. Jadwal & jam notifikasi diatur di Setelan › Notifikasi (notify.js, grup 'routine'), bukan di form tagihan.
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'bills', ICONS = ['⚡', '💧', '📶', '🔥', '📺', '🏠', '📱', '🚗', '🧾', '🗑️', '🎓', '🛡️'];
    const { esc, uid, today, fmtRp, fmtDate, parseRp, byId } = Mx;
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const D = () => AppModules.get(KEY), save = () => AppModules.changed(KEY);
    const isDate = s => !!Mx.parse(s);
    const isYm = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || ''));
    const ymOf = d => String(d).slice(0, 7);
    const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
    const ymLabel = ym => `${MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
    const ymLong = ym => new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const dayNo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
    const dueDate = (b, ym) => { const [y, m] = ym.split('-').map(Number), last = new Date(y, m, 0).getDate(); return `${ym}-${String(Math.min(b.due, last)).padStart(2, '0')}`; };
    const root = () => document.getElementById('billsSection');
    const ui = { filter: 'all' };

    // ---------- data ----------
    function normalize(raw) {
        const out = { items: [] }, ids = new Set();
        const src = raw && Array.isArray(raw.items) ? raw.items : raw && raw.items && typeof raw.items === 'object' ? Object.values(raw.items) : [];
        src.forEach(b => {
            if (!b || typeof b !== 'object') return;
            let id = String(b.id || uid()); while (ids.has(id)) id = uid(); ids.add(id);
            const due = Math.min(31, Math.max(1, Math.round(Number(b.due)) || 1)), pays = {};
            if (b.pays && typeof b.pays === 'object') Object.keys(b.pays).forEach(k => {
                const p = b.pays[k]; if (!isYm(k) || !p || typeof p !== 'object') return;
                pays[k] = { amount: Math.max(0, Math.round(Number(p.amount)) || 0), date: isDate(p.date) ? p.date : `${k}-01`, acc: typeof p.acc === 'string' ? p.acc : '', txId: p.txId != null ? p.txId : null, img: Mx.safeImg(p.img).slice(0, 200000) };
            });
            out.items.push({ id, name: String(b.name || 'Tagihan').slice(0, 40), icon: String(b.icon || '🧾').slice(0, 4), due, acc: typeof b.acc === 'string' ? b.acc : 'cash', remind: b.remind !== false, created: isDate(b.created) ? b.created : today(), pays });
        });
        return out;
    }
    function validate(obj) { const e = []; if (obj && obj.items != null && typeof obj.items !== 'object') e.push('items bukan daftar'); return e; }

    const txs = () => (window.App && App.State && Array.isArray(App.State.transactions)) ? App.State.transactions : [];
    const txOf = p => p && p.txId != null ? txs().find(t => String(t.id) === String(p.txId)) : null;
    // Lunas bila ada catatan bayar yang transaksinya masih ada. Bila belum ada transaksi sama sekali (data belum termuat), catatan dipercaya.
    const payOf = (b, ym) => { const p = b.pays[ym]; if (!p) return null; if (txs().length && p.txId != null && !txOf(p)) return null; return p; };
    const amountOf = p => { const t = txOf(p); return t ? Math.round(t.pengeluaran || 0) : p.amount; };
    const dateOf = p => { const t = txOf(p); return t && isDate(t.tanggal) ? t.tanggal : p.date; };
    const accOf = p => { const t = txOf(p); return t ? (t.jenisAkun === 'cash' ? 'cash' : 'saldo:' + (t.subWallet || 'seabank')) : p.acc; };
    const history = (b, n, upTo) => { const a = []; for (let i = n - 1; i >= 0; i--) { const ym = ymAdd(upTo, -i), p = payOf(b, ym); a.push({ ym, v: p ? amountOf(p) : null }); } return a; };
    const avg3 = (b, ym) => { const v = [1, 2, 3].map(i => payOf(b, ymAdd(ym, -i))).filter(Boolean).map(amountOf); return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : 0; };
    const status = (b, t) => {
        const ym = ymOf(t), p = payOf(b, ym); if (p) return { k: 'ok', t: 'Lunas', paid: true };
        const d = dayNo(dueDate(b, ym)) - dayNo(t);
        return d < 0 ? { k: 'bad', t: `Terlambat ${-d} hari` } : d === 0 ? { k: 'bad', t: 'Jatuh tempo hari ini' } : d <= 3 ? { k: 'warn', t: `${d} hari lagi` } : { k: 'n', t: `Tgl ${Math.min(b.due, new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate())}` };
    };

    // Untuk notifikasi (notify.js): tagihan belum lunas di bulan ini dan bulan depan (agar H-3 lintas bulan tetap muncul).
    function remindables(t) {
        const out = [], ym0 = ymOf(t);
        D().items.forEach(b => {
            if (b.remind === false) return;
            [0, 1].forEach(i => { const ym = ymAdd(ym0, i); if (i === 0 && payOf(b, ym)) return; if (ym < ymOf(b.created)) return; out.push({ id: b.id, name: b.name, icon: b.icon, ym, end: dueDate(b, ym), avg: avg3(b, ym) }); });
        });
        return out;
    }

    // ---------- akun ----------
    const wallets = () => (window.App && App.UI && Array.isArray(App.UI.SUB_WALLETS)) ? App.UI.SUB_WALLETS : [];
    const balKnown = () => !!(window.App && App.UI && App.UI.getBalances && txs());
    const accBal = a => { const b = balKnown() ? App.UI.getBalances() : null; return !b ? 0 : a === 'cash' ? b.cash : (b.sub[a.split(':')[1]] || 0); };
    const accLabel = a => a === 'cash' ? '💵 Cash' : (w => w ? `${w.icon} ${w.label}` : '🪪 Saldo')(wallets().find(x => x.key === String(a).split(':')[1]));
    const accOptions = sel => `<option value="cash"${sel === 'cash' ? ' selected' : ''}>💵 Cash · ${fmtRp(accBal('cash'))}</option>` + wallets().map(w => { const v = 'saldo:' + w.key; return `<option value="${esc(v)}"${sel === v ? ' selected' : ''}>${esc(w.icon)} ${esc(w.label)} · ${fmtRp(accBal(v))}</option>`; }).join('');
    const refreshApp = () => { try { if (App.DB && App.DB.save) App.DB.save(); if (App.UI && App.UI.renderAll) App.UI.renderAll(); } catch (e) { console.warn('Segarkan tampilan gagal:', e); } };
    const wireMoney = f => f.querySelectorAll('input[inputmode="numeric"]').forEach(i => i.addEventListener('input', () => { const v = i.value.replace(/\D/g, ''); i.value = v ? Number(v).toLocaleString('id-ID') : ''; }));

    // ---------- tampilan ----------
    function spark(b, ym) {
        const pts = history(b, 6, ym), v = pts.filter(p => p.v != null); if (v.length < 2) return '';
        const mx = Math.max(...v.map(p => p.v)), mn = Math.min(...v.map(p => p.v)), W = 118, H = 26;
        const xy = pts.map((p, i) => p.v == null ? null : [4 + i * ((W - 8) / 5), H - (mx === mn ? H / 2 : (p.v - mn) / (mx - mn) * (H - 6)) - 3]).filter(Boolean);
        return `<svg class="br-spark" width="${W}" height="${H}" aria-hidden="true"><polyline fill="none" stroke="var(--primary)" stroke-width="2" points="${xy.map(p => p.join(',')).join(' ')}"/>${xy.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="var(--primary)"/>`).join('')}</svg>`;
    }
    const pct = (a, b) => b ? (a - b) / b * 100 : null;
    const deltaHTML = d => d == null ? '' : `<span class="br-delta ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(0)}%</span>`;

    function render() {
        const r = root(); if (!r) return; const t = today(), ym = ymOf(t), items = D().items;
        const paidItems = items.filter(b => payOf(b, ym)), paid = paidItems.reduce((s, b) => s + amountOf(payOf(b, ym)), 0);
        const est = items.reduce((s, b) => { const p = payOf(b, ym); return s + (p ? amountOf(p) : avg3(b, ym)); }, 0);
        const prev = items.reduce((s, b) => { const p = payOf(b, ymAdd(ym, -1)); return s + (p ? amountOf(p) : 0); }, 0);
        const sorted = items.filter(b => ui.filter === 'all' || (ui.filter === 'done') === !!payOf(b, ym)).sort((a, b) => (!!payOf(a, ym) - !!payOf(b, ym)) || dueDate(a, ym).localeCompare(dueDate(b, ym)) || a.name.localeCompare(b.name));
        const head = `<div class="paylater-header"><h3 class="text-sm font-bold" style="color: var(--text-main); margin: 0;">🧾 Tagihan Rutin</h3><button class="btn btn-sm btn-outline" data-act="add">+ Tambah</button></div>`;
        if (!items.length) { r.innerHTML = head + Mx.empty('🧾', 'Belum ada tagihan rutin', 'Tambahkan listrik, PDAM, WiFi, dan lainnya. Nominalnya diisi tiap bulan saat kamu membayar.'); return; }
        const pctDone = Math.round(paidItems.length / items.length * 100), dEst = prev ? pct(est, prev) : null;
        r.innerHTML = head + `<div class="br-sum"><div class="br-sumtop"><b>${esc(ymLong(ym))}</b><span class="br-chip ${paidItems.length === items.length ? 'ok' : 'n'}">${paidItems.length}/${items.length} lunas</span></div>
        <div class="br-bar"><i style="width:${pctDone}%"></i></div>
        <div class="br-tiles"><div class="br-tile"><small>Sudah dibayar</small><b>${fmtRp(paid)}</b></div><div class="br-tile"><small>Perkiraan total bulan ini</small><b>${fmtRp(est)}</b>${dEst != null ? `<small>${deltaHTML(dEst)} vs bulan lalu</small>` : ''}</div></div></div>
        <div class="br-tabs" role="tablist">${[['all', 'Semua'], ['todo', 'Belum bayar'], ['done', 'Lunas']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${ui.filter === k}" class="${ui.filter === k ? 'on' : ''}" data-act="filter" data-f="${k}">${l}</button>`).join('')}</div>
        <div class="br-list">${sorted.length ? sorted.map(b => {
            const s = status(b, t), p = payOf(b, ym), last = payOf(b, ymAdd(ym, -1)), a3 = avg3(b, ym), cur = p ? amountOf(p) : null, dl = p && last ? pct(cur, amountOf(last)) : null;
            const line = p ? `Bulan ini ${fmtRp(cur)} ${deltaHTML(dl)}` : `Bulan lalu ${last ? fmtRp(amountOf(last)) : '—'} · rata-rata 3 bln ${a3 ? fmtRp(a3) : '—'}`;
            return `<div class="br-row"><div class="br-ic" aria-hidden="true">${esc(b.icon)}</div><div class="br-mid"><b>${esc(b.name)}</b> <span class="br-chip ${s.k}">${esc(s.t)}</span><div class="br-sub">${line}</div>${spark(b, ym)}</div>
            <div class="br-side">${p ? `<button class="btn btn-sm btn-primary" data-act="proof" data-id="${esc(b.id)}" data-ym="${ym}">🧾 Bukti</button><button class="btn btn-sm btn-outline" data-act="hist" data-id="${esc(b.id)}">Riwayat</button>` : `<button class="btn btn-sm btn-primary" data-act="pay" data-id="${esc(b.id)}">Bayar</button><button class="btn btn-sm btn-outline" data-act="hist" data-id="${esc(b.id)}">Riwayat</button>`}</div></div>`;
        }).join('') : '<p class="br-none">Tidak ada.</p>'}</div>`;
    }

    // ---------- form tagihan ----------
    function billForm(b) {
        const isNew = !b;
        Mx.modal({
            title: isNew ? 'Tambah tagihan rutin' : 'Ubah tagihan', size: 420,
            body: `<form novalidate><p class="mx-muted mx-xs" style="margin-top:0">Nominal tidak diisi di sini — diisi tiap bulan saat kamu membayar.</p>
            <div class="mx-field"><label for="brName">Nama tagihan</label><input id="brName" name="name" class="mx-input" maxlength="40" required placeholder="mis. Listrik PLN" value="${esc(b ? b.name : '')}"></div>
            <div class="mx-field"><label>Ikon</label><div class="br-icons" role="radiogroup" aria-label="Ikon">${ICONS.map(i => `<button type="button" role="radio" aria-checked="${(b ? b.icon : ICONS[0]) === i}" class="${(b ? b.icon : ICONS[0]) === i ? 'on' : ''}" data-icon="${i}">${i}</button>`).join('')}</div></div>
            <div class="mx-two"><div class="mx-field"><label for="brDue">Jatuh tempo tiap tanggal</label><input id="brDue" name="due" type="number" min="1" max="31" inputmode="numeric" class="mx-input" value="${b ? b.due : 25}"></div>
            <div class="mx-field"><label for="brAcc">Akun bayar biasanya</label><select id="brAcc" name="acc" class="mx-input">${accOptions(b ? b.acc : 'cash')}</select></div></div>
            <p class="mx-muted mx-xs">Bulan pendek (Februari) otomatis memakai tanggal terakhir bulan itu. Pengingat diatur di Setelan › Notifikasi.</p><p class="mx-err" data-err hidden></p>
            <div class="mx-foot">${b ? '<button type="button" class="mx-btn mx-btn-danger" data-del>Hapus</button>' : ''}<button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Simpan</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'); let icon = b ? b.icon : ICONS[0];
                f.querySelectorAll('[data-icon]').forEach(btn => btn.addEventListener('click', () => { icon = btn.dataset.icon; f.querySelectorAll('[data-icon]').forEach(x => { const on = x === btn; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); }));
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                const del = f.querySelector('[data-del]');
                if (del) del.addEventListener('click', async () => {
                    if (!await Mx.confirm(`Hapus tagihan "${b.name}"? Pengeluaran yang sudah tercatat di Riwayat tetap ada.`)) return;
                    D().items = D().items.filter(x => x.id !== b.id); save(); api.close(); render(); Mx.toast('Tagihan dihapus', 'info');
                });
                f.addEventListener('submit', e => {
                    e.preventDefault(); const name = f.elements.name.value.trim(), due = Math.round(Number(f.elements.due.value)), fail = m => { err.textContent = m; err.hidden = false; };
                    if (!name) return fail('Isi nama tagihan'); if (!(due >= 1 && due <= 31)) return fail('Tanggal jatuh tempo harus 1–31');
                    if (isNew) D().items.push({ id: uid(), name, icon, due, acc: f.elements.acc.value, remind: true, created: today(), pays: {} });
                    else { const q = byId(D().items, b.id); if (!q) return api.close(); Object.assign(q, { name, icon, due, acc: f.elements.acc.value }); }
                    save(); api.close(); render(); Mx.toast(isNew ? 'Tagihan ditambahkan' : 'Tagihan disimpan');
                });
                setTimeout(() => f.elements.name.focus(), 30);
            }
        });
    }

    // ---------- bayar ----------
    function payForm(b, ymPick) {
        const t = today(), cur = ymOf(t), opts = [ymAdd(cur, -2), ymAdd(cur, -1), cur, ymAdd(cur, 1)];
        const open = opts.filter(ym => !payOf(b, ym)); if (!open.length) return Mx.toast('Semua periode terdekat sudah lunas', 'info');
        const ym0 = ymPick && open.includes(ymPick) ? ymPick : open.includes(cur) ? cur : open[0];
        Mx.modal({
            title: `Bayar ${b.name}`, size: 420,
            body: `<form novalidate><div class="mx-field"><label for="brPer">Periode</label><select id="brPer" name="ym" class="mx-input">${opts.map(ym => `<option value="${ym}"${ym === ym0 ? ' selected' : ''}${payOf(b, ym) ? ' disabled' : ''}>${esc(ymLong(ym))}${payOf(b, ym) ? ' (lunas)' : ''}</option>`).join('')}</select></div>
            <div class="mx-field"><label for="brAmt">Nominal tagihan (sesuai tagihan asli)</label><div class="tbx-mi"><span>Rp</span><input id="brAmt" name="amt" class="mx-input" inputmode="numeric" placeholder="0" autocomplete="off"></div><span class="mx-xs" data-cmp></span></div>
            <div class="mx-field"><label for="brAcc2">Bayar dari akun (saldo akun berkurang)</label><select id="brAcc2" name="acc" class="mx-input">${accOptions(b.acc)}</select><span class="mx-xs" data-hint></span></div>
            <div class="mx-field"><label for="brDate">Tanggal bayar</label><input id="brDate" name="date" type="date" class="mx-input" max="${t}" value="${t}"></div>
            <div class="mx-field"><label>Bukti pembayaran (screenshot)</label>${Mx.imageFieldHTML('brProof', '')}<span class="mx-muted mx-xs">Opsional — bisa ditambahkan belakangan dari tombol Bukti.</span></div>
            <p class="mx-err" data-err hidden></p><div class="mx-foot"><button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Catat pembayaran</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'), hint = f.querySelector('[data-hint]'), cmp = f.querySelector('[data-cmp]'); wireMoney(f);
                const getProof = Mx.bindImageField(api.body);
                const upd = () => {
                    const a = f.elements.acc.value, need = parseRp(f.elements.amt.value), low = balKnown() && need > accBal(a), ym = f.elements.ym.value, last = payOf(b, ymAdd(ym, -1)), a3 = avg3(b, ym);
                    hint.textContent = low ? `⛔ Saldo akun kurang ${fmtRp(need - accBal(a))}. Kurangi nominal atau pilih akun lain.` : `Saldo akun: ${fmtRp(accBal(a))}${need > 0 ? ` → ${fmtRp(accBal(a) - need)}` : ''}`; hint.style.color = low ? 'var(--danger)' : 'var(--text-muted)';
                    if (need > 0 && last) { const d = pct(need, amountOf(last)); cmp.innerHTML = `${d > 0 ? '▲ naik' : d < 0 ? '▼ turun' : 'sama'} <b class="br-delta ${d > 0 ? 'up' : 'dn'}">${Math.abs(d).toFixed(0)}%</b> dari bulan lalu (${fmtRp(amountOf(last))})`; }
                    else cmp.textContent = last ? `Bulan lalu ${fmtRp(amountOf(last))}${a3 ? ` · rata-rata 3 bulan ${fmtRp(a3)}` : ''}` : (a3 ? `Rata-rata ${fmtRp(a3)}` : 'Belum ada riwayat sebelumnya'); cmp.style.color = 'var(--text-muted)';
                };
                ['input', 'change'].forEach(ev => ['amt', 'acc', 'ym'].forEach(n => f.elements[n].addEventListener(ev, upd))); upd();
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.addEventListener('submit', e => {
                    e.preventDefault(); const q = byId(D().items, b.id), fail = m => { err.textContent = m; err.hidden = false; };
                    if (!q) return api.close(); const amt = parseRp(f.elements.amt.value), ym = f.elements.ym.value, date = f.elements.date.value, acc = f.elements.acc.value;
                    if (amt <= 0) return fail('Isi nominal tagihan lebih dari 0'); if (!isYm(ym) || payOf(q, ym)) return fail('Periode ini sudah lunas'); if (!isDate(date)) return fail('Tanggal tidak valid'); if (date > today()) return fail('Tanggal tidak boleh di masa depan');
                    if (balKnown() && amt > accBal(acc)) return fail(`Saldo ${accLabel(acc).replace(/^\S+ /, '')} tidak cukup (tersedia ${fmtRp(accBal(acc))}). Pembayaran harus memakai saldo asli.`);
                    if (!(window.App && App.State && Array.isArray(App.State.transactions))) return fail('Data keuangan belum siap, coba lagi sebentar');
                    let txId = Date.now(); while (txs().some(x => x.id === txId)) txId++;
                    const tx = { id: txId, tanggal: date, jenisAkun: acc === 'cash' ? 'cash' : 'saldo', pemasukan: 0, pengeluaran: amt, kategori: 'lainnya', keterangan: `Tagihan ${q.name} · ${ymLabel(ym)}`, excludeFromBudget: false, _source: 'bill', billId: q.id, billYm: ym };
                    if (acc !== 'cash') tx.subWallet = acc.split(':')[1];
                    App.State.transactions.push(tx); q.pays[ym] = { amount: amt, date, acc, txId, img: Mx.safeImg(getProof()) }; q.acc = acc;
                    save(); api.close(); refreshApp(); render();
                    Mx.toast(`${q.name} ${fmtRp(amt)} lunas · tercatat di Pengeluaran · saldo ${accLabel(acc).replace(/^\S+ /, '')} kini ${fmtRp(accBal(acc))}`);
                    if (ym === cur && window.BYFun && BYFun.confetti && D().items.every(x => payOf(x, cur))) { BYFun.confetti(130); Mx.toast(`🎉 Semua tagihan ${ymLong(cur)} lunas!`); }
                });
                setTimeout(() => f.elements.amt.focus(), 30);
            }
        });
    }

    // ---------- bukti & riwayat ----------
    function proofView(b, ym) {
        const p = payOf(b, ym); if (!p) return Mx.toast('Periode ini belum lunas', 'info'); const prev = payOf(b, ymAdd(ym, -1)), amt = amountOf(p), img = Mx.safeImg(p.img), d = prev ? pct(amt, amountOf(prev)) : null;
        Mx.modal({
            title: `${b.icon} ${b.name} · ${ymLabel(ym)}`, size: 420,
            body: `<div class="br-paper"><span class="br-stamp">LUNAS</span><div class="br-amt">${fmtRp(amt)}</div><dl><dt>Dibayar</dt><dd>${esc(fmtDate(dateOf(p)))}</dd><dt>Akun</dt><dd>${esc(accLabel(accOf(p)))}</dd>${d != null ? `<dt>Dibanding bulan lalu</dt><dd>${deltaHTML(d)}</dd>` : ''}<dt>Pengeluaran</dt><dd>${txOf(p) ? '✔ tercatat · di Riwayat' : '—'}</dd></dl></div>
            <div class="mx-field"><label>Bukti pembayaran</label>${img ? `<img class="br-proof" src="${esc(img)}" alt="Bukti pembayaran ${esc(b.name)} ${esc(ymLabel(ym))}">` : '<p class="mx-muted mx-xs">Belum ada screenshot bukti.</p>'}</div>
            <div class="mx-field" data-edit hidden><label>${img ? 'Ganti bukti' : 'Tambah bukti'}</label>${Mx.imageFieldHTML('brProof2', img)}<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" data-save>Simpan bukti</button></div>
            <div class="mx-foot"><button type="button" class="mx-btn" data-mx-cancel>Tutup</button><button type="button" class="mx-btn mx-btn-primary" data-toggle>${img ? '🔁 Ganti bukti' : '📎 Tambah bukti'}</button></div>`,
            onMount: api => {
                const box = api.body.querySelector('[data-edit]'), get = Mx.bindImageField(box);
                api.body.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                api.body.querySelector('[data-toggle]').addEventListener('click', () => { box.hidden = !box.hidden; });
                box.querySelector('[data-save]').addEventListener('click', () => { const q = byId(D().items, b.id); if (!q || !q.pays[ym]) return api.close(); q.pays[ym].img = Mx.safeImg(get()); save(); api.close(); render(); Mx.toast(q.pays[ym].img ? 'Bukti disimpan' : 'Bukti dihapus'); });
            }
        });
    }
    function histView(b) {
        const t = today(), ym = ymOf(t), pts = history(b, 6, ym), mx = Math.max(...pts.map(p => p.v || 0), 1);
        const rows = Object.keys(b.pays).sort().reverse().filter(k => payOf(b, k)).slice(0, 24);
        Mx.modal({
            title: `${b.icon} ${b.name}`, size: 440,
            body: `<p class="mx-muted mx-xs" style="margin-top:0">Jatuh tempo tiap tanggal ${b.due} · rata-rata 3 bulan ${avg3(b, ym) ? fmtRp(avg3(b, ym)) : '—'}</p>
            <svg class="br-chart" viewBox="0 0 300 150" role="img" aria-label="Grafik 6 bulan terakhir">${pts.map((p, i) => { const h = p.v ? p.v / mx * 100 : 0, x = i * 50 + 8; return `<rect x="${x}" y="${120 - h}" width="34" height="${h}" rx="6" fill="${p.ym === ym ? 'var(--primary)' : 'var(--primary-light)'}"/><text x="${x + 17}" y="138" font-size="10" text-anchor="middle" fill="var(--text-muted)">${MON[+p.ym.slice(5) - 1]}</text>${p.v ? `<text x="${x + 17}" y="${114 - h}" font-size="9" text-anchor="middle" fill="var(--text-main)">${Math.round(p.v / 1000)}rb</text>` : ''}`; }).join('')}</svg>
            <div class="br-hist">${rows.length ? rows.map(k => `<div class="br-hrow"><span>${esc(ymLabel(k))} · <b>${fmtRp(amountOf(b.pays[k]))}</b></span><button class="btn btn-sm btn-outline" data-ym="${k}">🧾 Bukti</button></div>`).join('') : '<p class="mx-muted mx-xs">Belum ada pembayaran.</p>'}</div>
            <div class="mx-foot"><button type="button" class="mx-btn" data-mx-cancel>Tutup</button><button type="button" class="mx-btn" data-edit>✎ Ubah tagihan</button></div>`,
            onMount: api => {
                api.body.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                api.body.querySelector('[data-edit]').addEventListener('click', () => { api.close(); billForm(b); });
                api.body.querySelectorAll('[data-ym]').forEach(btn => btn.addEventListener('click', () => proofView(b, btn.dataset.ym)));
            }
        });
    }

    const acts = {
        add: () => billForm(null),
        filter: el => { ui.filter = el.dataset.f; render(); },
        pay: el => { const b = byId(D().items, el.dataset.id); if (b) payForm(b); },
        proof: el => { const b = byId(D().items, el.dataset.id); if (b) proofView(b, el.dataset.ym); },
        hist: el => { const b = byId(D().items, el.dataset.id); if (b) histView(b); }
    };

    AppModules.register(KEY, {
        label: 'Tagihan Rutin', views: [], normalize, validate,
        init() {
            const host = document.getElementById('view-planning'); if (!host || document.getElementById('billsSection')) return;
            const sec = document.createElement('section'); sec.id = 'billsSection'; sec.className = 'paylater-wrapper mx-view br-wrap';
            const after = document.getElementById('paylaterSection'); if (after) after.insertAdjacentElement('afterend', sec); else host.insertBefore(sec, host.firstChild);   // paylaterSection kini di dalam sub-tab Tagihan
            Mx.delegate(sec, acts); render();
        },
        refresh() { render(); },
        isBusy() { return !!document.querySelector('.mx-overlay'); },
        remindables: t => remindables(t || today()),
        urgent: t => D().items.filter(b => { const s = status(b, t || today()); return s.k === 'bad' || s.k === 'warn'; }).length,   // lencana sub-tab Kelola › Tagihan
        reminders: () => D().items.map(b => ({ id: b.id, name: b.name, icon: b.icon, remind: b.remind !== false })),   // dipakai Setelan › Notifikasi
        setRemind(id, on) { const b = byId(D().items, id); if (!b) return false; b.remind = !!on; save(); return true; },
        summary: () => ({ count: D().items.length })
    });
})();
