/* ==========================================================================
   MODUL BAWAAN / PACKING LIST (sub-tab Lemari › Bawaan)
   Data: AppModules 'packing' = { lists: [{ id, name, icon, date: ''|'YYYY-MM-DD', created, items: [{ id, text, done }] }] }
   - Daftar dibuat dari templat (Tas kuliah, Menginap, dll.) atau kosong; centang bisa di-reset untuk dipakai ulang.
   - "Dari Plan Outfit" menambahkan nama pakaian dari Plan Outfit di tanggal daftar (atau hari ini bila tanpa tanggal).
   - Daftar bertanggal yang belum lengkap memicu notifikasi (notify.js lewat api.pending()); hilang saat semua dicentang.
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'packing', VIEW = 'lm-bawaan', MAX_LISTS = 40, MAX_ITEMS = 80, ICONS = ['🎒', '👜', '🚗', '🧳', '🏃', '🕌', '🏖️', '🏔️', '🎓', '📝', '🧺', '💼'];
    const TPL = [
        { id: 'kuliah', name: 'Tas kuliah', icon: '🎒', items: ['Laptop & charger', 'Buku / catatan', 'Alat tulis', 'Botol minum', 'Dompet & HP', 'Kartu mahasiswa', 'Earphone', 'Powerbank'] },
        { id: 'harian', name: 'Bawaan harian', icon: '👜', items: ['Dompet', 'HP & charger', 'Kunci', 'Masker', 'Tisu / hand sanitizer', 'Botol minum'] },
        { id: 'trip1', name: 'Perjalanan sehari', icon: '🚗', items: ['Dompet & KTP', 'HP & powerbank', 'Charger', 'Botol minum', 'Jas hujan / payung', 'Obat pribadi', 'Tisu basah'] },
        { id: 'trip', name: 'Menginap / liburan', icon: '🧳', items: ['KTP / tiket', 'Dompet & uang tunai', 'HP, charger & powerbank', 'Perlengkapan mandi', 'Obat pribadi', 'Pakaian dalam & kaus kaki', 'Sandal / sepatu', 'Jaket', 'Handuk kecil', 'Earphone', 'Adaptor / kabel'] },
        { id: 'olahraga', name: 'Olahraga', icon: '🏃', items: ['Baju olahraga', 'Sepatu', 'Handuk kecil', 'Botol minum', 'Kaus kaki', 'Baju ganti'] },
        { id: 'ibadah', name: 'Ibadah (Jumat / masjid)', icon: '🕌', items: ['Baju koko / sopan', 'Peci / kerudung', 'Sarung / sajadah', 'Sandal', 'Dompet & HP'] },
        { id: 'kosong', name: 'Daftar kosong', icon: '📝', items: [] }
    ];
    const { esc, uid, today, addDays, fmtDate, byId } = Mx;
    const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
    const D = () => AppModules.get(KEY), save = () => AppModules.changed(KEY);
    const root = () => document.getElementById('view-' + VIEW);
    const prog = l => ({ done: l.items.filter(i => i.done).length, total: l.items.length });
    const dayNo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

    function normalize(raw) {
        const seen = new Set();
        return { lists: arr(raw && raw.lists).filter(l => l && typeof l === 'object' && l.id && l.name && !seen.has(String(l.id)) && seen.add(String(l.id))).slice(0, MAX_LISTS).map(l => {
            const ids = new Set();
            return { id: String(l.id), name: String(l.name).slice(0, 50), icon: ICONS.includes(l.icon) ? l.icon : ICONS[0], date: isDate(l.date) ? l.date : '', created: isDate(l.created) ? l.created : today(),
                items: arr(l.items).filter(i => i && String(i.text || '').trim()).slice(0, MAX_ITEMS).map(i => ({ id: String(i.id || uid()), text: String(i.text).trim().slice(0, 80), done: !!i.done })).filter(i => !ids.has(i.id) && ids.add(i.id)) };
        }) };
    }
    function validate(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['format data tidak valid'];
        const e = []; if (raw.lists != null && typeof raw.lists !== 'object') e.push('daftar bawaan tidak valid');
        arr(raw.lists).forEach((l, i) => { if (!l || typeof l !== 'object' || !l.name) e.push(`daftar #${i + 1} tidak punya nama`); });
        return e.slice(0, 5);
    }
    function pending(t, days) {   // daftar bertanggal (hari ini s/d 'days' ke depan) yang belum lengkap
        return D().lists.filter(l => l.date && l.date >= t && l.date <= addDays(t, days)).map(l => Object.assign({ id: l.id, name: l.name, date: l.date }, prog(l))).filter(x => x.total > 0 && x.done < x.total);
    }

    // ---------- tampilan ----------
    const when = l => { if (!l.date) return ''; const n = dayNo(l.date) - dayNo(today()); return `${n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : n > 0 ? `${n} hari lagi` : `${-n} hari lalu`} · ${fmtDate(l.date, { weekday: 'short', day: 'numeric', month: 'short' })}`; };
    function listHTML(l) {
        const { done, total } = prog(l), pct = total ? Math.round(done / total * 100) : 0, full = total > 0 && done === total, id = esc(l.id);
        const its = l.items.map(i => `<div class="pk-row"><button type="button" class="pk-it${i.done ? ' done' : ''}" role="checkbox" aria-checked="${i.done}" data-act="tgl" data-id="${id}" data-iid="${esc(i.id)}"><span class="pk-bx" aria-hidden="true">${i.done ? '✓' : ''}</span><span>${esc(i.text)}</span></button><button type="button" class="mx-icon pk-x" data-act="deli" data-id="${id}" data-iid="${esc(i.id)}" aria-label="Hapus ${esc(i.text)}">✕</button></div>`).join('');
        return `<div class="mx-card pk-list${full ? ' full' : ''}"><div class="pk-top"><span class="pk-ic" aria-hidden="true">${l.icon}</span><div class="pk-nm"><b>${esc(l.name)}</b><span class="mx-muted mx-xs">${l.date ? esc(when(l)) + ' · ' : ''}${done}/${total}${full ? ' · ✓ Lengkap' : ''}</span></div><button type="button" class="mx-icon" data-act="edit" data-id="${id}" aria-label="Ubah ${esc(l.name)}">✎</button></div>
        ${total ? `<div class="mx-progress"><div style="width:${pct}%"></div></div>` : ''}
        <div class="pk-items">${its || '<p class="mx-muted mx-xs">Belum ada barang.</p>'}</div>
        <form class="pk-add" data-form="add" data-id="${id}"><input class="mx-input" name="t" maxlength="80" placeholder="Tambah barang…" aria-label="Tambah barang ke ${esc(l.name)}" autocomplete="off"><button type="submit" class="mx-btn mx-btn-sm mx-btn-primary" aria-label="Tambah">+</button></form>
        <div class="mx-row pk-acts"><button type="button" class="mx-btn mx-btn-sm" data-act="outfit" data-id="${id}">👗 Dari Plan Outfit</button><button type="button" class="mx-btn mx-btn-sm" data-act="reset" data-id="${id}"${done ? '' : ' disabled'}>↺ Reset centang</button></div></div>`;
    }
    function render() {
        const r = root(); if (!r) return; const S = D();
        const lists = S.lists.slice().sort((a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1) || (a.date || '').localeCompare(b.date || '') || a.created.localeCompare(b.created));
        r.innerHTML = `<div class="mx-head"><div><h2>🧳 Bawaan</h2><p class="mx-muted mx-xs">Daftar barang yang harus dibawa. Centang saat sudah masuk tas.</p></div><button type="button" class="mx-btn mx-btn-primary" data-act="add">+ Daftar</button></div>
        ${lists.length ? lists.map(listHTML).join('') : `<div class="mx-card">${Mx.empty('🧳', 'Belum ada daftar bawaan', 'Mulai dari templat siap pakai.')}<div class="mx-chips pk-tpls">${TPL.filter(x => x.id !== 'kosong').map(x => `<button type="button" class="mx-chip" data-act="tpl" data-tpl="${x.id}">${x.icon} ${esc(x.name)}</button>`).join('')}</div></div>`}`;
    }

    // ---------- form ----------
    function form(l, presetTpl) {
        const isNew = !l, t0 = TPL.find(x => x.id === (presetTpl || 'kuliah')) || TPL[0], ic = l ? l.icon : t0.icon;
        Mx.modal({
            title: isNew ? 'Daftar bawaan baru' : 'Ubah daftar', size: 400,
            body: `<form novalidate>${isNew ? `<div class="mx-field"><label for="pkTpl">Templat</label><select id="pkTpl" name="tpl" class="mx-input">${TPL.map(x => `<option value="${x.id}"${x.id === t0.id ? ' selected' : ''}>${x.icon} ${esc(x.name)}${x.items.length ? ` (${x.items.length} barang)` : ''}</option>`).join('')}</select></div>` : ''}
            <div class="mx-field"><label for="pkName">Nama</label><input id="pkName" name="name" class="mx-input" maxlength="50" value="${esc(l ? l.name : t0.name)}"></div>
            <div class="mx-field"><label>Ikon</label><div class="mx-chips" data-icons>${ICONS.map(i => `<button type="button" class="mx-chip${i === ic ? ' on' : ''}" data-icon="${i}" aria-pressed="${i === ic}">${i}</button>`).join('')}</div></div>
            <div class="mx-field"><label for="pkDate">Untuk tanggal (opsional)</label><input id="pkDate" name="date" type="date" class="mx-input" value="${l ? l.date : ''}"><span class="mx-muted mx-xs">Bila diisi, kamu diingatkan malam sebelumnya selama daftar belum lengkap.</span></div>
            <p class="mx-err" data-err hidden></p>
            <div class="mx-foot">${isNew ? '' : '<button type="button" class="mx-btn mx-btn-danger" data-del>Hapus</button>'}<button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Simpan</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'); let icon = ic, touched = false;
                const setIcon = v => { icon = v; f.querySelectorAll('[data-icon]').forEach(x => { x.classList.toggle('on', x.dataset.icon === v); x.setAttribute('aria-pressed', x.dataset.icon === v); }); };
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.querySelector('[data-icons]').addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (b) { touched = true; setIcon(b.dataset.icon); } });
                if (isNew) f.elements.tpl.addEventListener('change', () => { const x = TPL.find(y => y.id === f.elements.tpl.value); if (!x) return; f.elements.name.value = x.name; if (!touched) setIcon(x.icon); });
                const del = f.querySelector('[data-del]');
                if (del) del.addEventListener('click', async () => { if (!(await Mx.confirm(`Hapus daftar "${l.name}" beserta ${l.items.length} barangnya?`))) return; D().lists = D().lists.filter(x => x.id !== l.id); save(); api.close(); render(); Mx.toast('Daftar dihapus'); });
                f.addEventListener('submit', e => {
                    e.preventDefault(); const name = f.elements.name.value.trim(), date = f.elements.date.value, fail = m => { err.textContent = m; err.hidden = false; };
                    if (!name) return fail('Nama wajib diisi'); if (date && !isDate(date)) return fail('Tanggal tidak valid');
                    if (isNew) {
                        if (D().lists.length >= MAX_LISTS) return fail(`Maksimal ${MAX_LISTS} daftar`);
                        const x = TPL.find(y => y.id === f.elements.tpl.value) || TPL[0];
                        D().lists.push({ id: uid(), name, icon, date, created: today(), items: x.items.map(text => ({ id: uid(), text, done: false })) });
                    } else { const q = byId(D().lists, l.id); if (!q) return api.close(); q.name = name; q.icon = icon; q.date = date; }
                    save(); api.close(); render(); Mx.toast('Daftar disimpan');
                });
                setTimeout(() => f.elements.name.focus(), 120);
            }
        });
    }

    const acts = {
        add: () => form(null),
        tpl: el => form(null, el.dataset.tpl),
        edit: el => { const l = byId(D().lists, el.dataset.id); if (l) form(l); },
        tgl: el => { const l = byId(D().lists, el.dataset.id), i = l && l.items.find(x => x.id === el.dataset.iid); if (!i) return; i.done = !i.done; save(); render(); },
        deli: el => { const l = byId(D().lists, el.dataset.id); if (!l) return; l.items = l.items.filter(x => x.id !== el.dataset.iid); save(); render(); },
        reset: el => { const l = byId(D().lists, el.dataset.id); if (!l) return; l.items.forEach(i => { i.done = false; }); save(); render(); Mx.toast('Centang direset'); },
        outfit: el => {
            const l = byId(D().lists, el.dataset.id), wd = AppModules.has('wardrobe') ? AppModules.api('wardrobe') : null; if (!l) return;
            const d = l.date && l.date >= today() ? l.date : today(), names = wd && wd.planFor ? wd.planFor(d) : [];
            if (!names.length) return Mx.toast(`Belum ada Plan Outfit di ${d === today() ? 'hari ini' : fmtDate(d, { day: 'numeric', month: 'short' })}`, 'info');
            const have = new Set(l.items.map(i => i.text.toLowerCase())), add = names.map(n => n.slice(0, 80)).filter(n => !have.has(n.toLowerCase()));
            if (l.items.length + add.length > MAX_ITEMS) return Mx.toast(`Maksimal ${MAX_ITEMS} barang per daftar`, 'error');
            if (!add.length) return Mx.toast('Semua pakaian plan sudah ada di daftar', 'info');
            add.forEach(text => l.items.push({ id: uid(), text, done: false })); save(); render(); Mx.toast(`${add.length} pakaian ditambahkan`);
        }
    };

    AppModules.register(KEY, {
        label: 'Bawaan', views: [VIEW], normalize, validate,
        init() {
            const r = root(); if (!r) return; Mx.delegate(r, acts);
            r.addEventListener('submit', e => {
                const f = e.target.closest('[data-form="add"]'); if (!f) return; e.preventDefault();
                const l = byId(D().lists, f.dataset.id), text = f.elements.t.value.trim(); if (!l || !text) return;
                if (l.items.length >= MAX_ITEMS) return Mx.toast(`Maksimal ${MAX_ITEMS} barang per daftar`, 'error');
                l.items.push({ id: uid(), text: text.slice(0, 80), done: false }); save(); render();
                const nf = r.querySelector(`[data-form="add"][data-id="${CSS.escape(l.id)}"] input`); if (nf) nf.focus();
            });
        },
        show() { render(); },
        refresh() { const r = root(); if (r && r.classList.contains('active') && !(document.activeElement && r.contains(document.activeElement)) && !document.querySelector('.mx-overlay')) render(); },
        isBusy() { return !!document.querySelector('.mx-overlay'); },
        pending, summary: () => ({ count: D().lists.length, pending: pending(today(), 7).length })
    });
})();
