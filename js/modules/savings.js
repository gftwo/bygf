/* ==========================================================================
   MODUL TABUNGAN (sub-tab Keuangan › Tabungan)
   Saldo tabungan berdiri sendiri: TIDAK masuk ke saldo Cash/Saldo, total saldo, Alokasi, Laporan, maupun widget.
   Data: AppModules 'savings' = { pots: [{ id, name, icon, target, due, created, entries: [{ id, date, amount, note }] }] }
   - due (opsional, 'YYYY-MM-DD') = target tanggal; dipakai untuk "perlu setor berapa" dan proyeksi tercapai kapan (dari laju 30 hari terakhir).
   - amount > 0 = setor, amount < 0 = tarik. Saldo selalu dihitung dari jumlah entri (tidak disimpan terpisah → tidak bisa selisih).
   - Saldo awal dicatat sebagai entri pertama "Saldo awal".
   - entri.acc ('' | 'cash' | 'saldo:<dompet>') = akun asal/tujuan uang. Setor memotong akun itu, tarik menambahkannya (dipakai App.UI.getBalances lewat moves()).
     Saldo tabungannya sendiri tetap tidak masuk total saldo. acc kosong = tidak mengubah saldo akun mana pun.
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'savings', VIEW = 'tb-tabungan', ICONS = ['🐷', '💰', '🏦', '🎯', '💻', '📱', '✈️', '🎓', '🏠', '🛟', '🎁', '💍'];
    const { esc, uid, today, fmtRp, fmtDate, parseRp, byId } = Mx;
    const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
    const D = () => AppModules.get(KEY), save = () => AppModules.changed(KEY);
    const root = () => document.getElementById('view-' + VIEW);
    const balance = p => p.entries.reduce((s, e) => s + e.amount, 0);
    const total = () => D().pots.reduce((s, p) => s + balance(p), 0);
    const dayNo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
    const diffDays = (a, b) => dayNo(b) - dayNo(a);
    // Rencana menuju target (murni, bisa diuji): { tone: 'ok'|'warn'|'bad'|'done', lines: [teks] }; null bila tak ada target.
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
    const ui = { open: new Set() }, ACC_KEY = 'bygf.tbAcc';
    const wallets = () => (window.App && App.UI && App.UI.SUB_WALLETS) || [];
    const accLabel = a => a === 'cash' ? '💵 Cash' : (w => w ? `${w.icon} ${w.label}` : '🪪 Saldo')(wallets().find(x => 'saldo:' + x.key === a));
    const accBal = a => { const b = (window.App && App.UI && App.UI.getBalances) ? App.UI.getBalances() : null; return !b ? 0 : a === 'cash' ? b.cash : (b.sub[a.split(':')[1]] || 0); };
    const accOptions = (sel, none) => `${none ? '<option value="">Tanpa mengubah saldo</option>' : ''}<option value="cash"${sel === 'cash' ? ' selected' : ''}>💵 Cash / Tunai · ${fmtRp(accBal('cash'))}</option>${wallets().map(w => `<option value="saldo:${w.key}"${sel === 'saldo:' + w.key ? ' selected' : ''}>${w.icon} ${w.label} · ${fmtRp(accBal('saldo:' + w.key))}</option>`).join('')}`;
    const lastAcc = () => { try { return localStorage.getItem(ACC_KEY) || 'cash'; } catch (e) { return 'cash'; } };
    const rememberAcc = a => { try { if (a) localStorage.setItem(ACC_KEY, a); } catch (e) { /* abaikan */ } };
    const refreshBalances = () => { try { if (window.App && App.UI && App.UI.renderBalances) App.UI.renderBalances(); if (AppModules.has('home')) AppModules.refresh(['home']); } catch (e) { /* abaikan */ } };

    function normalize(raw) {
        const seen = new Set();
        const pots = arr(raw && raw.pots).filter(p => p && typeof p === 'object' && p.id && p.name && !seen.has(String(p.id)) && seen.add(String(p.id))).map(p => {
            const ids = new Set();
            return {
                id: String(p.id), name: String(p.name).slice(0, 40), icon: ICONS.includes(p.icon) ? p.icon : ICONS[0],
                target: Math.max(0, Math.round(Number(p.target) || 0)), due: isDate(p.due) ? p.due : '', created: isDate(p.created) ? p.created : today(),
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
    function potHTML(p) {
        const bal = balance(p), open = ui.open.has(p.id), pct = p.target ? Math.max(0, Math.min(100, Math.round(bal / p.target * 100))) : 0;
        const hist = p.entries.slice().sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 60).map(e => `<div class="tb-ent"><div class="tb-ent-d"><b>${esc(e.note || (e.amount > 0 ? 'Setor' : 'Tarik'))}</b><span class="mx-muted mx-xs">${fmtDate(e.date)}${e.acc ? ` · ${e.amount > 0 ? 'dari' : 'ke'} ${esc(accLabel(e.acc))}` : ''}</span></div><span class="tb-amt ${e.amount > 0 ? 'in' : 'out'}">${e.amount > 0 ? '+' : '−'}${fmtRp(Math.abs(e.amount))}</span>${e.acc ? '' : `<button type="button" class="mx-icon" data-act="linkent" data-id="${esc(p.id)}" data-eid="${esc(e.id)}" aria-label="Hubungkan ke akun" title="Hubungkan ke akun agar saldo ikut berubah">🔗</button>`}<button type="button" class="mx-icon" data-act="delent" data-id="${esc(p.id)}" data-eid="${esc(e.id)}" aria-label="Hapus catatan">🗑</button></div>`).join('');
        return `<div class="mx-card tb-pot"><div class="tb-top"><span class="tb-ic" aria-hidden="true">${p.icon}</span><div class="tb-nm"><b>${esc(p.name)}</b>${p.target ? `<span class="mx-muted mx-xs">Target ${fmtRp(p.target)} · ${pct}%${p.due ? ' · ' + fmtDate(p.due, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span>` : ''}</div><button type="button" class="mx-icon" data-act="editpot" data-id="${esc(p.id)}" aria-label="Ubah ${esc(p.name)}">✎</button></div>
        <div class="tb-bal">${fmtRp(bal)}</div>${p.target ? `<div class="mx-progress"><div style="width:${pct}%"></div></div>` : ''}${(pl => pl ? `<div class="tb-plan ${pl.tone}">${pl.lines.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '')(plan(p, today()))}
        <div class="mx-row"><button type="button" class="mx-btn mx-btn-primary mx-btn-sm" data-act="setor" data-id="${esc(p.id)}">+ Setor</button><button type="button" class="mx-btn mx-btn-sm" data-act="tarik" data-id="${esc(p.id)}"${bal > 0 ? '' : ' disabled'}>− Tarik</button><button type="button" class="mx-btn mx-btn-sm tb-hist" data-act="hist" data-id="${esc(p.id)}" aria-expanded="${open}">Riwayat (${p.entries.length}) ${open ? '▴' : '▾'}</button></div>
        ${open ? `<div class="tb-hl">${hist || '<p class="mx-muted mx-xs">Belum ada catatan.</p>'}</div>` : ''}</div>`;
    }
    function render() {
        const r = root(); if (!r) return; const S = D();
        r.innerHTML = `<div class="mx-head"><div><h2>🐷 Tabungan</h2></div><button type="button" class="mx-btn mx-btn-primary" data-act="addpot">+ Tabungan</button></div>
        <div class="mx-card tb-sum"><span class="mx-muted mx-xs">Total tabungan</span><div class="tb-total">${fmtRp(total())}</div><span class="tb-chip">Tidak dihitung di total saldo</span></div>
        ${S.pots.length ? S.pots.map(potHTML).join('') : `<div class="mx-card">${Mx.empty('🐷', 'Belum ada tabungan', 'Ketuk + Tabungan untuk membuat yang pertama.')}</div>`}`;
    }

    // ---------- form ----------
    const moneyIn = (id, name, val, ph) => `<input id="${id}" name="${name}" class="mx-input" inputmode="numeric" autocomplete="off" placeholder="${ph || '0'}" value="${val ? Number(val).toLocaleString('id-ID') : ''}">`;
    const wireMoney = f => f.querySelectorAll('input[inputmode="numeric"]').forEach(i => i.addEventListener('input', () => { const v = i.value.replace(/\D/g, ''); i.value = v ? parseInt(v, 10).toLocaleString('id-ID') : ''; }));
    function potForm(p) {
        const isNew = !p, ic = p ? p.icon : ICONS[0];
        Mx.modal({
            title: isNew ? 'Tabungan baru' : 'Ubah tabungan', size: 400,
            body: `<form novalidate><div class="mx-field"><label for="tbName">Nama</label><input id="tbName" name="name" class="mx-input" maxlength="40" value="${esc(p ? p.name : '')}" placeholder="mis. Dana darurat"></div>
            <div class="mx-field"><label>Ikon</label><div class="mx-chips" data-icons>${ICONS.map(i => `<button type="button" class="mx-chip${i === ic ? ' on' : ''}" data-icon="${i}" aria-pressed="${i === ic}">${i}</button>`).join('')}</div></div>
            ${isNew ? `<div class="mx-field"><label for="tbInit">Saldo awal (opsional)</label>${moneyIn('tbInit', 'init', 0)}</div><div class="mx-field"><label for="tbInitAcc">Ambil saldo awal dari</label><select id="tbInitAcc" name="initacc" class="mx-input">${accOptions('', true)}</select></div>` : ''}
            <div class="mx-field"><label for="tbTarget">Target (opsional)</label>${moneyIn('tbTarget', 'target', p ? p.target : 0)}</div>
            <div class="mx-field"><label for="tbDue">Target tanggal (opsional)</label><input id="tbDue" name="due" type="date" class="mx-input" value="${p ? p.due : ''}"><span class="mx-muted mx-xs">Diisi bersama target, kamu akan melihat perlu menabung berapa per minggu/bulan.</span></div>
            <p class="mx-err" data-err hidden></p>
            <div class="mx-foot">${isNew ? '' : '<button type="button" class="mx-btn mx-btn-danger" data-del>Hapus</button>'}<button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Simpan</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'); let icon = ic; wireMoney(f);
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.querySelector('[data-icons]').addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (!b) return; icon = b.dataset.icon; f.querySelectorAll('[data-icon]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
                const del = f.querySelector('[data-del]');
                if (del) del.addEventListener('click', async () => {
                    if (!(await Mx.confirm(`Hapus tabungan "${p.name}" beserta ${p.entries.length} catatannya? Saldo ${fmtRp(balance(p))} ikut hilang${p.entries.some(e => e.acc) ? ', dan saldo akun yang terkait dikembalikan seperti sebelum tabungan ini' : ''}.`))) return;
                    D().pots = D().pots.filter(x => x.id !== p.id); ui.open.delete(p.id); save(); api.close(); render(); Mx.toast('Tabungan dihapus');
                });
                f.addEventListener('submit', e => {
                    e.preventDefault(); const name = f.elements.name.value.trim(), target = parseRp(f.elements.target.value), due = f.elements.due.value;
                    if (!name) { err.textContent = 'Nama wajib diisi'; err.hidden = false; return; }
                    if (due && !isDate(due)) { err.textContent = 'Tanggal target tidak valid'; err.hidden = false; return; }
                    if (isNew) {
                        const init = parseRp(f.elements.init.value), np = { id: uid(), name, icon, target, due: target ? due : '', created: today(), entries: [] };
                        if (init > 0) { const acc = f.elements.initacc.value; np.entries.push({ id: uid(), date: today(), amount: init, note: 'Saldo awal', acc }); rememberAcc(acc); }
                        D().pots.push(np);
                    } else { const q = byId(D().pots, p.id); if (!q) return api.close(); q.name = name; q.icon = icon; q.target = target; q.due = target ? due : ''; }
                    save(); api.close(); render(); Mx.toast('Tabungan disimpan');
                });
                setTimeout(() => f.elements.name.focus(), 30);
            }
        });
    }
    function moveForm(p, dir) {   // dir: 1 = setor, -1 = tarik
        Mx.modal({
            title: `${dir > 0 ? 'Setor ke' : 'Tarik dari'} ${p.name}`, size: 380,
            body: `<form novalidate><div class="mx-field"><label for="tbAmt">Jumlah</label>${moneyIn('tbAmt', 'amt', 0)}</div>
            <div class="mx-field"><label for="tbAcc">${dir > 0 ? 'Ambil dari akun' : 'Kembalikan ke akun'}</label><select id="tbAcc" name="acc" class="mx-input">${accOptions(lastAcc(), false)}</select><span class="mx-xs" data-hint></span></div>
            <div class="mx-two"><div class="mx-field"><label for="tbDate">Tanggal</label><input id="tbDate" name="date" type="date" class="mx-input" max="${today()}" value="${today()}"></div>
            <div class="mx-field"><label for="tbNote">Catatan</label><input id="tbNote" name="note" class="mx-input" maxlength="80" placeholder="opsional"></div></div>
            ${dir < 0 ? `<p class="mx-muted mx-xs">Saldo tersedia ${fmtRp(balance(p))}</p>` : ''}<p class="mx-err" data-err hidden></p>
            <div class="mx-foot"><button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">${dir > 0 ? 'Setor' : 'Tarik'}</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'), hint = f.querySelector('[data-hint]'); wireMoney(f);
                const upd = () => { const a = f.elements.acc.value, need = parseRp(f.elements.amt.value), low = dir > 0 && a && need > accBal(a); hint.textContent = !a ? '' : low ? `⚠️ Saldo akun kurang ${fmtRp(need - accBal(a))} — tetap bisa dicatat, saldo akun jadi minus.` : `Saldo akun: ${fmtRp(accBal(a))}${need > 0 ? ` → ${fmtRp(accBal(a) - dir * need)}` : ''}`; hint.style.color = low ? 'var(--danger)' : 'var(--text-muted)'; };
                f.elements.acc.addEventListener('change', upd); f.elements.amt.addEventListener('input', upd); upd();
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.addEventListener('submit', e => {
                    e.preventDefault(); const amt = parseRp(f.elements.amt.value), date = f.elements.date.value, q = byId(D().pots, p.id), fail = m => { err.textContent = m; err.hidden = false; };
                    if (!q) return api.close(); if (amt <= 0) return fail('Isi jumlah lebih dari 0'); if (!isDate(date)) return fail('Tanggal tidak valid');
                    if (dir < 0 && amt > balance(q)) return fail('Melebihi saldo tabungan');
                    const acc = f.elements.acc.value; q.entries.push({ id: uid(), date, amount: dir * amt, note: f.elements.note.value.trim().slice(0, 80), acc }); rememberAcc(acc);
                    save(); api.close(); render(); refreshBalances();
                    Mx.toast(`${dir > 0 ? 'Setoran dicatat' : 'Penarikan dicatat'} · saldo ${accLabel(acc)} ${dir > 0 ? 'berkurang' : 'bertambah'} ${fmtRp(amt)} (kini ${fmtRp(accBal(acc))})`);
                });
                setTimeout(() => f.elements.amt.focus(), 30);
            }
        });
    }

    const acts = {
        addpot: () => potForm(null),
        editpot: el => { const p = byId(D().pots, el.dataset.id); if (p) potForm(p); },
        setor: el => { const p = byId(D().pots, el.dataset.id); if (p) moveForm(p, 1); },
        tarik: el => { const p = byId(D().pots, el.dataset.id); if (p) moveForm(p, -1); },
        hist: el => { const id = el.dataset.id; if (ui.open.has(id)) ui.open.delete(id); else ui.open.add(id); render(); },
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
            p.entries = p.entries.filter(x => x.id !== e.id); save(); render();
        }
    };

    AppModules.register(KEY, {
        label: 'Tabungan', views: [VIEW], normalize, validate,
        onChange() { refreshBalances(); },
        moves() { const o = []; D().pots.forEach(p => p.entries.forEach(e => { if (e.acc) o.push({ acc: e.acc, delta: -e.amount }); })); return o; },
        init() { const r = root(); if (r) Mx.delegate(r, acts); },
        show() { render(); },
        refresh() { const r = root(); if (r && r.classList.contains('active') && !(document.activeElement && r.contains(document.activeElement))) render(); },
        isBusy() { return !!document.querySelector('.mx-overlay'); },
        plan: (p, t) => plan(p, t || today()),
        summary: () => ({ total: total(), count: D().pots.length })
    });
})();
