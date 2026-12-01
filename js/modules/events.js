/* ==========================================================================
   MODUL HARI PENTING (sub-tab Tugas › Hari Penting) — hitung mundur ulang tahun, anniversary, ujian, dsb.
   Data: AppModules 'events' = { items: [{ id, name, icon, date: 'YYYY-MM-DD', repeat: 'none'|'yearly', note }] }
   - repeat 'yearly': tanggal asli disimpan (tahun lahir/awal dipertahankan untuk menghitung "ke-N"); kejadian berikutnya dihitung.
   - 29 Februari di tahun biasa dirayakan 28 Februari.
   - Notifikasi (H-n & hari-H) dibuat oleh notify.js lewat api.upcoming(); kartu Beranda lewat api.upcoming().
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'events', VIEW = 'ev-hari', MAX = 200, ICONS = ['🎂', '💝', '🎓', '✈️', '🏁', '📝', '🎉', '🕌', '🏥', '💼', '📌', '⭐'];
    const { esc, uid, today, fmtDate, byId } = Mx;
    const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
    const D = () => AppModules.get(KEY), save = () => AppModules.changed(KEY);
    const root = () => document.getElementById('view-' + VIEW);
    const pad = n => String(n).padStart(2, '0');
    const dayNo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
    const diff = (a, b) => dayNo(b) - dayNo(a);          // hari dari a ke b

    function normalize(raw) {
        const seen = new Set();
        return { items: arr(raw && raw.items).filter(x => x && typeof x === 'object' && x.id && x.name && isDate(x.date) && !seen.has(String(x.id)) && seen.add(String(x.id))).slice(0, MAX).map(x => ({
            id: String(x.id), name: String(x.name).slice(0, 60), icon: ICONS.includes(x.icon) ? x.icon : '📌', date: x.date,
            repeat: x.repeat === 'yearly' ? 'yearly' : 'none', note: String(x.note || '').slice(0, 200)
        })) };
    }
    function validate(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['format data tidak valid'];
        const e = []; if (raw.items != null && typeof raw.items !== 'object') e.push('daftar hari penting tidak valid');
        arr(raw.items).forEach((x, i) => { if (!x || typeof x !== 'object' || !x.name) e.push(`hari penting #${i + 1} tidak punya nama`); else if (!isDate(x.date)) e.push(`hari penting "${x.name}" tanggalnya tidak valid`); });
        return e.slice(0, 5);
    }

    // ---------- perhitungan (murni) ----------
    function occurrence(it, from) {   // tanggal kejadian pertama yang >= from
        if (it.repeat !== 'yearly') return it.date;
        const [, m, d] = it.date.split('-').map(Number);
        for (let y = Number(from.slice(0, 4)); y <= Number(from.slice(0, 4)) + 1; y++) {
            const c = `${y}-${pad(m)}-${pad(Math.min(d, new Date(y, m, 0).getDate()))}`;
            if (c >= from) return c;
        }
        return it.date;
    }
    function info(it, t) {
        const next = occurrence(it, t), left = diff(t, next), years = it.repeat === 'yearly' ? Number(next.slice(0, 4)) - Number(it.date.slice(0, 4)) : 0;
        return { it, next, left, years: years > 0 ? years : 0, past: it.repeat !== 'yearly' && left < 0 };
    }
    function upcoming(t, days) {   // untuk notifikasi & Beranda: kejadian hari ini s/d 'days' hari ke depan, terurut
        return D().items.map(x => info(x, t)).filter(x => !x.past && x.left >= 0 && x.left <= days)
            .sort((a, b) => a.left - b.left || a.it.name.localeCompare(b.it.name))
            .map(x => ({ id: x.it.id, name: x.it.name, icon: x.it.icon, date: x.next, left: x.left, years: x.years }));
    }
    const badge = n => n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : n > 0 ? `${n} hari lagi` : `${-n} hari lalu`;

    // ---------- tampilan ----------
    function cardHTML(x) {
        const { it } = x, tone = x.past ? ' past' : x.left === 0 ? ' now' : x.left <= 7 ? ' soon' : '';
        const sub = `${fmtDate(x.next, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}${it.repeat === 'yearly' ? ' · tiap tahun' : ''}${x.years ? ` · ke-${x.years}` : ''}`;
        return `<div class="ev-card${tone}"><span class="ev-ic" aria-hidden="true">${it.icon}</span><div class="ev-tx"><b>${esc(it.name)}</b><span class="mx-muted mx-xs">${esc(sub)}</span>${it.note ? `<span class="mx-xs ev-note">${esc(it.note)}</span>` : ''}</div><span class="ev-bd">${badge(x.left)}</span><button type="button" class="mx-icon" data-act="edit" data-id="${esc(it.id)}" aria-label="Ubah ${esc(it.name)}">✎</button></div>`;
    }
    function render() {
        const r = root(); if (!r) return; const t = today(), all = D().items.map(x => info(x, t));
        const up = all.filter(x => !x.past).sort((a, b) => a.left - b.left || a.it.name.localeCompare(b.it.name)), past = all.filter(x => x.past).sort((a, b) => b.left - a.left).slice(0, 20);
        r.innerHTML = `<div class="mx-head"><div><h2>📌 Hari Penting</h2><p class="mx-muted mx-xs">Hitung mundur dan pengingat untuk hari yang tidak boleh terlewat.</p></div><button type="button" class="mx-btn mx-btn-primary" data-act="add">+ Hari penting</button></div>
        ${up.length ? `<div class="ev-list">${up.map(cardHTML).join('')}</div>` : `<div class="mx-card">${Mx.empty('📌', 'Belum ada hari penting', 'Ketuk + Hari penting, misalnya ulang tahun atau anniversary.')}</div>`}
        ${past.length ? `<details class="ev-past"><summary>Sudah lewat (${past.length})</summary><div class="ev-list">${past.map(cardHTML).join('')}</div></details>` : ''}`;
    }

    // ---------- form ----------
    function form(it) {
        const isNew = !it, ic = it ? it.icon : ICONS[0];
        Mx.modal({
            title: isNew ? 'Hari penting baru' : 'Ubah hari penting', size: 400,
            body: `<form novalidate><div class="mx-field"><label for="evName">Nama</label><input id="evName" name="name" class="mx-input" maxlength="60" value="${esc(it ? it.name : '')}" placeholder="mis. Ulang tahun Bybi"></div>
            <div class="mx-field"><label>Ikon</label><div class="mx-chips" data-icons>${ICONS.map(i => `<button type="button" class="mx-chip${i === ic ? ' on' : ''}" data-icon="${i}" aria-pressed="${i === ic}">${i}</button>`).join('')}</div></div>
            <div class="mx-two"><div class="mx-field"><label for="evDate">Tanggal</label><input id="evDate" name="date" type="date" class="mx-input" value="${it ? it.date : today()}"></div>
            <div class="mx-field"><label for="evRep">Ulangi</label><select id="evRep" name="repeat" class="mx-input"><option value="none"${it && it.repeat === 'none' ? ' selected' : ''}>Sekali saja</option><option value="yearly"${!it || it.repeat === 'yearly' ? ' selected' : ''}>Setiap tahun</option></select></div></div>
            <div class="mx-field"><label for="evNote">Catatan (opsional)</label><input id="evNote" name="note" class="mx-input" maxlength="200" value="${esc(it ? it.note : '')}"></div>
            <p class="mx-err" data-err hidden></p>
            <div class="mx-foot">${isNew ? '' : '<button type="button" class="mx-btn mx-btn-danger" data-del>Hapus</button>'}<button type="button" class="mx-btn" data-mx-cancel>Batal</button><button type="submit" class="mx-btn mx-btn-primary">Simpan</button></div></form>`,
            onMount: api => {
                const f = api.body.querySelector('form'), err = f.querySelector('[data-err]'); let icon = ic;
                f.querySelector('[data-mx-cancel]').addEventListener('click', api.close);
                f.querySelector('[data-icons]').addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (!b) return; icon = b.dataset.icon; f.querySelectorAll('[data-icon]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
                const del = f.querySelector('[data-del]');
                if (del) del.addEventListener('click', async () => { if (!(await Mx.confirm(`Hapus "${it.name}"?`))) return; D().items = D().items.filter(x => x.id !== it.id); save(); api.close(); render(); Mx.toast('Dihapus'); });
                f.addEventListener('submit', e => {
                    e.preventDefault(); const name = f.elements.name.value.trim(), date = f.elements.date.value, fail = m => { err.textContent = m; err.hidden = false; };
                    if (!name) return fail('Nama wajib diisi'); if (!isDate(date)) return fail('Tanggal tidak valid');
                    const v = { name, icon, date, repeat: f.elements.repeat.value === 'yearly' ? 'yearly' : 'none', note: f.elements.note.value.trim() };
                    if (isNew) { if (D().items.length >= MAX) return fail(`Maksimal ${MAX} hari penting`); D().items.push(Object.assign({ id: uid() }, v)); }
                    else { const q = byId(D().items, it.id); if (!q) return api.close(); Object.assign(q, v); }
                    save(); api.close(); render(); Mx.toast('Disimpan');
                });
                setTimeout(() => f.elements.name.focus(), 120);
            }
        });
    }
    const acts = { add: () => form(null), edit: el => { const it = byId(D().items, el.dataset.id); if (it) form(it); } };

    AppModules.register(KEY, {
        label: 'Hari Penting', views: [VIEW], normalize, validate,
        init() { const r = root(); if (r) Mx.delegate(r, acts); },
        show() { render(); },
        refresh() { const r = root(); if (r && r.classList.contains('active') && !document.querySelector('.mx-overlay')) render(); },
        isBusy() { return !!document.querySelector('.mx-overlay'); },
        upcoming, occurrence: (it, from) => occurrence(it, from),
        summary: () => ({ count: D().items.length, next: upcoming(today(), 30).slice(0, 3) })
    });
})();
