/* ==========================================================================
   MODUL BRANKAS SANDI — penyimpan kata sandi pribadi, terenkripsi di perangkat.
   Keamanan:
   - Kunci utama TIDAK pernah disimpan. Kunci enkripsi diturunkan dengan PBKDF2-SHA256 (250.000 iterasi, salt acak 16 byte).
   - Isi brankas dienkripsi AES-256-GCM (IV acak tiap simpan). Yang tersimpan/ter-sinkron (Firebase, backup JSON) hanya ciphertext.
   - Teks asli hanya ada di memori saat terbuka; terkunci otomatis (diam 2 menit / app disembunyikan > 1 menit / ganti akun).
   - Lupa kunci utama = isi brankas tidak bisa dipulihkan (tidak ada jalur "reset sandi").
   Data: AppModules 'vault' = { v:1, salt, check:{iv,ct}, data:{iv,ct}|null }
   ========================================================================== */
(function () {
    'use strict';
    const KEY = 'vault', ITER = 250000, CHECK = 'BYGF-VAULT-OK', IDLE_MS = 120000, AWAY_MS = 60000, CLIP_MS = 30000;
    // [kunci, nama, domain untuk logo dari web (null = tanpa logo web), emoji cadangan bila logo gagal dimuat/offline]
    const CATS = [['facebook', 'Facebook', 'facebook.com', '📘'], ['instagram', 'Instagram', 'instagram.com', '📷'], ['gmail', 'Gmail', 'mail.google.com', '✉️'], ['game', 'Game', null, '🎮'], ['other', 'Other', null, '🔖']];
    const OTHER = CATS[CATS.length - 1], BASE = CATS.slice(0, -1);
    let session = null, ui = { q: '', cat: '', reveal: new Set(), fails: 0, lockUntil: 0, busy: false }, idleT = null, hiddenAt = 0, writeQ = Promise.resolve();
    const customOf = () => (session && Array.isArray(session.cats)) ? session.cats : [];
    const allCats = () => [...BASE, ...customOf().map(c => [c.k, c.name, null, c.emoji]), OTHER]; // "Other" selalu terakhir
    const catOf = k => allCats().find(c => c[0] === k);
    const catKey = k => catOf(k) ? k : 'other'; // kategori tak dikenal / dihapus → Other
    const cleanCats = a => (Array.isArray(a) ? a : []).filter(c => c && typeof c === 'object' && /^[\w-]{1,40}$/.test(String(c.k || '')) && String(c.name || '').trim()).slice(0, 30).map(c => ({ k: String(c.k), name: String(c.name).trim().slice(0, 24), emoji: String(c.emoji || '🔖').slice(0, 4) }));
    const parsePayload = a => Array.isArray(a) ? { items: a, cats: [] } : { items: Array.isArray(a && a.items) ? a.items : [], cats: cleanCats(a && a.cats) }; // format lama = array saja
    const logo = (k, cls) => { const c = catOf(catKey(k)); return c[2] ? `<img class="vt-logo ${cls || ''}" src="https://www.google.com/s2/favicons?domain=${c[2]}&sz=64" alt="" width="24" height="24" loading="lazy" referrerpolicy="no-referrer" data-fb="${c[3]}">` : `<span class="vt-logo-emoji ${cls || ''}" aria-hidden="true">${c[3]}</span>`; };
    const { esc, uid } = Mx;
    const D = () => AppModules.get(KEY), root = () => document.getElementById('view-vault-home');
    const hasCrypto = () => !!(window.crypto && crypto.subtle && window.isSecureContext !== false);
    const enc = new TextEncoder(), dec = new TextDecoder();
    const b64 = buf => { let s = ''; new Uint8Array(buf).forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
    const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const isB64 = s => typeof s === 'string' && s.length < 4000000 && /^[A-Za-z0-9+/]*={0,2}$/.test(s);
    const pair = o => (o && typeof o === 'object' && isB64(o.iv) && isB64(o.ct) && o.iv && o.ct) ? { iv: o.iv, ct: o.ct } : null;

    // ----- kripto -----
    async function derive(pass, salt) {
        const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function seal(key, text) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
        return { iv: b64(iv), ct: b64(ct) };
    }
    async function open(key, p) { return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p.iv) }, key, unb64(p.ct))); }

    // ----- generator sandi -----
    function randInt(max) { const lim = Math.floor(0x100000000 / max) * max; const a = new Uint32Array(1); do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % max; }
    function generate(len, symbols) {
        const L = 'abcdefghijkmnopqrstuvwxyz', U = 'ABCDEFGHJKLMNPQRSTUVWXYZ', N = '23456789', S = '!@#$%^&*-_=+?';
        const sets = [L, U, N].concat(symbols ? [S] : []), all = sets.join(''), out = sets.map(s => s[randInt(s.length)]);
        while (out.length < len) out.push(all[randInt(all.length)]);
        for (let i = out.length - 1; i > 0; i--) { const j = randInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
        return out.join('');
    }
    function strength(p) {
        let pool = 0; if (/[a-z]/.test(p)) pool += 26; if (/[A-Z]/.test(p)) pool += 26; if (/\d/.test(p)) pool += 10; if (/[^A-Za-z0-9]/.test(p)) pool += 20;
        const bits = p.length * Math.log2(pool || 1);
        return bits < 40 ? ['Lemah', '#ef4444', 25] : bits < 60 ? ['Cukup', '#f59e0b', 55] : bits < 80 ? ['Kuat', '#10b981', 80] : ['Sangat kuat', '#059669', 100];
    }

    // ----- normalisasi / validasi (hanya ciphertext) -----
    function normalize(raw) {
        raw = raw && typeof raw === 'object' ? raw : {};
        const salt = isB64(raw.salt) ? raw.salt : '';
        return { v: 1, salt, check: salt ? pair(raw.check) : null, data: salt ? pair(raw.data) : null };
    }
    function validate(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['format brankas tidak valid'];
        const e = []; if (raw.salt != null && !isB64(raw.salt)) e.push('salt tidak valid');
        if (raw.salt && !pair(raw.check)) e.push('penanda kunci tidak valid');
        if (raw.data != null && !pair(raw.data)) e.push('isi terenkripsi tidak valid');
        return e;
    }

    // ----- sesi (memori saja) -----
    const curUid = () => (window.App && App.State.user && App.State.user.uid) || '';
    function touch() { clearTimeout(idleT); if (session) idleT = setTimeout(() => lock('Terkunci otomatis karena tidak ada aktivitas'), IDLE_MS); }
    function lock(msg) {
        const was = !!session; session = null; clearTimeout(idleT); ui.reveal.clear(); ui.q = ''; ui.cat = '';
        document.querySelectorAll('.vt-modal-ov').forEach(x => x.remove()); // tutup form yang masih berisi sandi
        ui.bioTried = false; render(); if (was && msg) Mx.toast(msg, 'info');
    }
    function persist() { // enkripsi ulang seluruh isi lalu simpan (antrean agar urutan tulis aman)
        const s = session; if (!s) return Promise.resolve();
        const snapshot = JSON.stringify({ v: 2, items: s.items, cats: s.cats || [] }); // kategori kustom ikut terenkripsi
        writeQ = writeQ.then(async () => {
            if (session !== s) return;
            const e = await seal(s.key, snapshot); D().data = e; s.lastCt = e.ct; AppModules.changed(KEY);
        }).catch(err => { console.error('Gagal menyimpan brankas', err); Mx.toast('Gagal menyimpan brankas', 'error'); });
        return writeQ;
    }

    async function setup(pass) {
        const salt = crypto.getRandomValues(new Uint8Array(16)), key = await derive(pass, salt);
        D().salt = b64(salt); D().check = await seal(key, CHECK); D().data = null;
        session = { key, items: [], cats: [], salt: D().salt, uid: curUid(), lastCt: '' };
        await persist(); touch();
    }
    async function unlock(pass) {
        const d = D(); if (!d.salt || !d.check) throw new Error('belum-ada');
        const key = await derive(pass, unb64(d.salt));
        let ok = false; try { ok = (await open(key, d.check)) === CHECK; } catch (e) { ok = false; }
        if (!ok) throw new Error('salah');
        let pl = { items: [], cats: [] }; if (d.data) { try { pl = parsePayload(JSON.parse(await open(key, d.data))); } catch (e) { throw new Error('rusak'); } }
        session = { key, items: [], cats: pl.cats, salt: d.salt, uid: curUid(), lastCt: d.data ? d.data.ct : '' };
        session.items = pl.items.filter(i => i && typeof i === 'object' && i.id).map(i => Object.assign(i, { category: catKey(i.category) }));
        touch();
    }

    // ----- sidik jari (hanya di APK): kunci utama dibungkus kunci Android Keystore yang butuh sidik jari; sandi kunci utama tetap jalan sebagai cadangan -----
    const NB = () => (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.BygfNative) || null;
    const bioFlag = () => 'bygf.vaultBio.' + curUid();
    const bioOn = () => { try { return !!NB() && localStorage.getItem(bioFlag()) === D().salt && !!D().salt; } catch (e) { return false; } };
    const bioOff = async () => { try { localStorage.removeItem(bioFlag()); } catch (e) { /* abaikan */ } try { const n = NB(); if (n && n.disableBiometric) await n.disableBiometric(); } catch (e) { /* abaikan */ } };
    async function bioAvailable() { try { const n = NB(); if (!n || !n.isBiometricAvailable) return false; return !!(await n.isBiometricAvailable()).available; } catch (e) { return false; } }
    async function bioEnable(pass) {
        try {
            const n = NB(); const r = await n.enableBiometric({ secret: pass });
            if (r && r.ok) { localStorage.setItem(bioFlag(), D().salt); Mx.toast('Sidik jari aktif untuk Brankas'); return true; }
        } catch (e) { if (!/cancel|batal|user/i.test(String(e && (e.message || e)))) Mx.toast('Gagal mengaktifkan sidik jari', 'error'); }
        return false;
    }
    async function bioUnlock() {
        if (ui.busy || !bioOn()) return; ui.busy = true;
        try {
            const r = await NB().unlockBiometric(); if (!r || !r.secret) throw new Error('kosong');
            try { await unlock(r.secret); ui.fails = 0; render(); }
            catch (x) { if (x.message === 'salah') { await bioOff(); Mx.toast('Kunci utama sudah berubah — masukkan kunci utama lalu aktifkan sidik jari lagi', 'info'); render(); } else Mx.toast('Isi brankas tidak bisa dibaca (data rusak)', 'error'); }
        } catch (e) { if (/gugur|belum diaktifkan|kunci tidak ada/i.test(String(e && (e.message || e)))) { await bioOff(); render(); Mx.toast('Sidik jari perlu diaktifkan lagi', 'info'); } /* selain itu: dibatalkan/sensor gagal → pakai kunci utama */ }
        ui.busy = false; const i = root() && root().querySelector('#vtPass'); if (i && !session) i.focus();
    }

    // ----- ekspor / impor brankas terenkripsi (berkas hanya berisi ciphertext; dibuka dengan kunci utama yang sama) -----
    const stamp = () => new Date().toISOString().slice(0, 10);
    async function exportVault() {
        const d = D(); if (!d.salt || !d.check) return Mx.toast('Brankas belum dibuat', 'error');
        const text = JSON.stringify({ bygf: 'vault', v: 1, exportedAt: new Date().toISOString(), vault: { v: 1, salt: d.salt, check: d.check, data: d.data } }, null, 2), name = `BYgf-Brankas-${stamp()}.bygfvault`;
        try {
            if (App.Native && App.Native.saveFile) { const where = await App.Native.saveFile(name, text); Mx.toast('Brankas diekspor ke ' + where); return; }
            const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); Mx.toast('Brankas diekspor (terenkripsi)');
        } catch (e) { console.error(e); Mx.toast('Gagal mengekspor brankas', 'error'); }
    }
    async function importVault(file) {
        if (!file) return;
        try {
            if (file.size > 8000000) return Mx.toast('Berkas terlalu besar', 'error');
            const j = JSON.parse(await file.text()), raw = j && j.bygf === 'vault' ? j.vault : null, errs = validate(raw);
            if (!raw || errs.length || !raw.salt || !pair(raw.check)) return Mx.toast('Berkas bukan ekspor Brankas yang valid', 'error');
            const cur = D();
            if (cur.salt && !(await Mx.confirm('Brankas yang ada di sini akan DIGANTI dengan isi berkas ini. Salinan lama disimpan di perangkat. Lanjutkan?'))) return;
            if (cur.salt && window.App && App.LocalStore) App.LocalStore.put('vaultprev:' + curUid(), { at: new Date().toISOString(), vault: JSON.parse(JSON.stringify(cur)) });
            const n = normalize(raw); session = null; clearTimeout(idleT); await bioOff();
            cur.salt = n.salt; cur.check = n.check; cur.data = n.data; AppModules.changed(KEY); render(); Mx.toast('Brankas diimpor — buka dengan kunci utama dari brankas itu');
        } catch (e) { console.error(e); Mx.toast('Gagal membaca berkas brankas', 'error'); }
    }
    const toolRow = () => `<div class="mx-row vt-io"><button type="button" class="mx-btn" data-act="export">⬇️ Ekspor</button><label class="mx-btn" for="vtImp" style="cursor:pointer">⬆️ Impor<input type="file" id="vtImp" accept=".bygfvault,.json,application/json" hidden></label></div>`;

    // ----- tampilan -----
    const cardWrap = (inner) => `<section class="mx-card vt-card">${inner}</section>`;
    function viewUnsupported() { return cardWrap(Mx.empty('⚠️', 'Brankas tidak tersedia', 'Peramban ini tidak mendukung enkripsi (butuh alamat https). Buka lewat GitHub Pages / aplikasi Android.')); }
    function viewSetup() {
        return cardWrap(`<div class="vt-hero">🔐</div><h2 class="mx-h2">Buat Kunci Utama</h2>
        <p class="mx-muted">Satu kunci utama untuk membuka semua sandi di sini. Kunci ini <b>tidak disimpan di mana pun</b> — kalau lupa, isi brankas tidak bisa dipulihkan siapa pun, termasuk saya.</p>
        <form id="vtSetup" autocomplete="off"><div class="mx-field"><label for="vtP1">Kunci utama (min. 8 karakter)</label><input id="vtP1" type="password" class="mx-input" autocomplete="new-password" minlength="8" required></div>
        <div class="vt-meter" aria-hidden="true"><i id="vtBar"></i></div><small class="mx-muted" id="vtBarTxt"></small>
        <div class="mx-field"><label for="vtP2">Ulangi kunci utama</label><input id="vtP2" type="password" class="mx-input" autocomplete="new-password" required></div>
        <label class="vt-agree"><input type="checkbox" id="vtAgree"> <span>Saya mengerti: jika lupa kunci utama, isi brankas hilang permanen.</span></label>
        <p class="vt-err" id="vtErr" role="alert" hidden></p><button type="submit" class="mx-btn mx-btn-primary">Buat Brankas</button></form>
        <p class="mx-muted" style="margin-top:1rem">Sudah punya brankas dari perangkat lain?</p>${toolRow()}`);
    }
    function viewLocked() {
        return cardWrap(`<div class="vt-hero">🔒</div><h2 class="mx-h2">Brankas terkunci</h2><p class="mx-muted">Masukkan kunci utama untuk membuka sandi-sandimu.</p>
        <form id="vtUnlock" autocomplete="off"><div class="mx-field"><label for="vtPass">Kunci utama</label><input id="vtPass" type="password" class="mx-input" autocomplete="current-password" required></div>
        <p class="vt-err" id="vtErr" role="alert" hidden></p><button type="submit" class="mx-btn mx-btn-primary" id="vtGo">Buka</button></form>
        ${bioOn() ? '<button type="button" class="mx-btn" data-act="bio-unlock" style="margin-top:.6rem">👆 Buka dengan sidik jari</button>' : ''}${toolRow()}`);
    }
    function listHTML() {
        const q = ui.q.trim().toLocaleLowerCase('id-ID');
        const rows = session.items.filter(i => (!ui.cat || i.category === ui.cat) && (!q || [i.title, i.account, i.username, i.number, i.url, i.note].some(v => String(v || '').toLocaleLowerCase('id-ID').includes(q))))
            .sort((a, b) => String(a.title).localeCompare(String(b.title), 'id'));
        if (!rows.length) return session.items.length ? Mx.empty('🔍', 'Tidak ada yang cocok') : Mx.empty('🔑', 'Brankas masih kosong', 'Tekan "+ Tambah" untuk menyimpan sandi pertamamu.');
        return rows.map(i => {
            const shown = ui.reveal.has(i.id), safeUrl = /^https?:\/\//i.test(i.url || '') ? i.url : '';
            return `<article class="vt-item" data-id="${esc(i.id)}"><div class="vt-ico" aria-hidden="true">${logo(i.category)}</div>
            <div class="vt-main"><b>${esc(i.title)}</b>
            ${[['account', 'Akun'], ['username', 'Username'], ['number', 'Nomor']].map(([f, lb]) => i[f] ? `<div class="vt-line"><span class="vt-lbl">${lb}</span><span class="vt-val">${esc(i[f])}</span><button type="button" class="mx-icon" data-act="copy" data-f="${f}" aria-label="Salin ${lb.toLowerCase()}">📋</button></div>` : '').join('')}
            ${[['password', 'Sandi', '••••••••••'], ['pin', 'PIN', '••••••']].map(([f, lb, mask]) => i[f] ? `<div class="vt-line"><span class="vt-lbl">${lb}</span><code class="vt-val vt-pw">${shown ? esc(i[f]) : mask}</code><button type="button" class="mx-icon" data-act="reveal" aria-label="${shown ? 'Sembunyikan' : 'Tampilkan'} ${lb.toLowerCase()}">${shown ? '🙈' : '👁️'}</button><button type="button" class="mx-icon" data-act="copy" data-f="${f}" aria-label="Salin ${lb.toLowerCase()}">📋</button></div>` : '').join('')}
            ${safeUrl ? `<a class="vt-url" href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer">${esc(safeUrl.replace(/^https?:\/\//i, '').slice(0, 40))}</a>` : ''}
            ${i.note ? `<small class="mx-muted vt-note">${esc(i.note)}</small>` : ''}</div>
            <div class="vt-acts"><button type="button" class="mx-icon" data-act="edit" aria-label="Ubah">✏️</button><button type="button" class="mx-icon" data-act="del" aria-label="Hapus">🗑️</button></div></article>`;
        }).join('');
    }
    function customHTML() {
        const c = customOf();
        return `<b class="vt-sub">Kategori kustom</b>` + (c.length ? c.map(x => `<div class="vt-crow" data-k="${esc(x.k)}"><span>${esc(x.emoji)} ${esc(x.name)}</span><button type="button" class="mx-icon" data-act="delcat" aria-label="Hapus kategori ${esc(x.name)}">🗑️</button></div>`).join('') : '<p class="mx-muted">Belum ada. Tekan "+ Kategori" di atas daftar.</p>');
    }
    function catForm() {
        Mx.modal({
            title: 'Kategori baru', size: 380,
            body: `<form id="vtCatForm" autocomplete="off"><div class="mx-field"><label for="vtCN">Nama kategori</label><input id="vtCN" class="mx-input" maxlength="24" required placeholder="Cth: Bank, Kantor"></div>
            <div class="mx-field"><label for="vtCE">Ikon (emoji)</label><input id="vtCE" class="mx-input" maxlength="4" value="🔖"></div>
            <p class="vt-err" id="vtCErr" role="alert" hidden></p><button type="submit" class="mx-btn mx-btn-primary">Simpan kategori</button></form>`,
            onMount(m) {
                m.el.classList.add('vt-modal-ov'); const $ = id => m.el.querySelector('#' + id); touch();
                $('vtCatForm').addEventListener('submit', e => {
                    e.preventDefault(); if (!session) { m.close(); return; }
                    const name = $('vtCN').value.trim(), emoji = $('vtCE').value.trim() || '🔖';
                    const dup = allCats().some(c => String(c[1]).toLocaleLowerCase('id-ID') === name.toLocaleLowerCase('id-ID'));
                    if (!name || dup) { $('vtCErr').textContent = name ? 'Nama kategori sudah ada' : 'Isi nama kategori'; $('vtCErr').hidden = false; return; }
                    if (customOf().length >= 30) { $('vtCErr').textContent = 'Maksimal 30 kategori kustom'; $('vtCErr').hidden = false; return; }
                    session.cats = [...customOf(), { k: 'c' + uid().replace(/[^\w-]/g, '').slice(0, 12), name, emoji }];
                    persist(); m.close(); render(); Mx.toast('Kategori ditambahkan');
                });
                setTimeout(() => $('vtCN').focus(), 0);
            }
        });
    }
    function viewOpen() {
        return `<div class="mx-head"><div><h2 class="mx-h2">🔐 Brankas Sandi</h2><p class="mx-muted">${session.items.length} sandi · terenkripsi AES-256 · kunci otomatis bila tidak dipakai 2 menit</p></div>
        <div class="mx-row"><button type="button" class="mx-btn mx-btn-primary" data-act="add">+ Tambah</button><button type="button" class="mx-btn" data-act="lock">🔒 Kunci</button></div></div>
        ${NB() ? `<div class="mx-row vt-io"><button type="button" class="mx-btn" data-act="${bioOn() ? 'bio-off' : 'bio-on'}">${bioOn() ? '👆 Matikan sidik jari' : '👆 Aktifkan sidik jari'}</button></div>` : ''}${toolRow()}
        <div class="mx-tools"><input type="search" id="vtQ" class="mx-input" placeholder="Cari nama app, akun, nomor, catatan…" value="${esc(ui.q)}" aria-label="Cari sandi"></div>
        <div class="mx-tools vt-chips"><button type="button" class="mx-chip${ui.cat ? '' : ' on'}" data-act="cat" data-c="">Semua</button>${allCats().map(([k, v]) => `<button type="button" class="mx-chip vt-chip${ui.cat === k ? ' on' : ''}" data-act="cat" data-c="${k}">${logo(k, 'vt-chip-ico')}${esc(v)}</button>`).join('')}<button type="button" class="mx-chip" data-act="addcat" aria-label="Tambah kategori">+ Kategori</button></div>
        <div class="mx-card vt-list" id="vtList">${listHTML()}</div>
        <details class="vt-adv"><summary>Pengaturan brankas</summary><div class="vt-custom" id="vtCustom">${customHTML()}</div><div class="mx-row"><button type="button" class="mx-btn" data-act="chpass">Ubah kunci utama</button><button type="button" class="mx-btn mx-btn-danger" data-act="reset">Reset brankas…</button></div></details>`;
    }
    function render() {
        const el = root(); if (!el) return;
        if (!(window.App && App.State && App.State.isAdmin)) { el.innerHTML = ''; return; } // khusus admin
        if (!hasCrypto()) { el.innerHTML = viewUnsupported(); return; }
        const typing = document.activeElement && el.contains(document.activeElement) && document.activeElement.id === 'vtQ';
        if (typing && session) { const l = el.querySelector('#vtList'); if (l) { l.innerHTML = listHTML(); return; } }
        el.innerHTML = !D().salt ? viewSetup() : !session ? viewLocked() : viewOpen();
        const f = el.querySelector('#vtP1, #vtPass'); if (f && !session) setTimeout(() => f.focus(), 0);
    }

    // ----- form tambah / ubah -----
    function itemForm(item) {
        const it = Object.assign({ title: '', account: '', username: '', number: '', password: '', pin: '', url: '', category: 'facebook', note: '' }, item || {});
        Mx.modal({
            title: item ? 'Ubah sandi' : 'Tambah sandi', size: 460,
            body: `<form id="vtForm" autocomplete="off"><div class="mx-field"><label for="vtT">Nama app / situs</label><input id="vtT" class="mx-input" maxlength="80" required value="${esc(it.title)}"></div>
            <div class="mx-field"><label for="vtA">Akun (nama akun / ID)</label><input id="vtA" class="mx-input" maxlength="120" value="${esc(it.account)}"></div>
            <div class="mx-field"><label for="vtU">Username / email</label><input id="vtU" class="mx-input" maxlength="120" value="${esc(it.username)}" autocapitalize="off"></div>
            <div class="mx-field"><label for="vtNo">Nomor (HP / rekening / kartu)</label><input id="vtNo" class="mx-input" maxlength="60" inputmode="tel" value="${esc(it.number)}"></div>
            <div class="mx-field"><label for="vtW">Sandi</label><div class="vt-pwrow"><input id="vtW" type="password" class="mx-input" maxlength="200" value="${esc(it.password)}" autocomplete="off"><button type="button" class="mx-icon" id="vtEye" aria-label="Tampilkan sandi">👁️</button></div>
            <div class="vt-meter" aria-hidden="true"><i id="vtBar2"></i></div><small class="mx-muted" id="vtBarTxt2"></small></div>
            <div class="mx-field"><label for="vtP">PIN</label><input id="vtP" type="password" class="mx-input" maxlength="30" inputmode="numeric" autocomplete="off" value="${esc(it.pin)}"></div>
            <div class="vt-gen"><button type="button" class="mx-btn mx-btn-sm" id="vtGen">🎲 Buat sandi acak</button><label>Panjang <input type="number" id="vtLen" class="mx-input" min="8" max="64" value="16"></label><label class="vt-agree"><input type="checkbox" id="vtSym" checked> Simbol</label></div>
            <div class="mx-field"><label id="vtCL">Kategori</label><div class="vt-catpick" role="radiogroup" aria-labelledby="vtCL">${allCats().map(([k, v]) => `<label class="vt-catopt"><input type="radio" name="vtC" value="${k}" ${catKey(it.category) === k ? 'checked' : ''}><span>${logo(k, 'vt-chip-ico')}${esc(v)}</span></label>`).join('')}</div><small class="mx-muted">Mau kategori lain? Tutup form ini lalu tekan "+ Kategori" di atas daftar.</small></div>
            <div class="mx-field"><label for="vtL">Alamat situs (opsional)</label><input id="vtL" class="mx-input" maxlength="200" placeholder="https://…" value="${esc(it.url)}"></div>
            <div class="mx-field"><label for="vtN">Catatan khusus (bebas)</label><textarea id="vtN" class="mx-input" rows="4" maxlength="1500" placeholder="Pertanyaan keamanan, kode cadangan, info lain…">${esc(it.note)}</textarea></div>
            <p class="vt-err" id="vtFErr" role="alert" hidden></p><button type="submit" class="mx-btn mx-btn-primary">Simpan</button></form>`,
            onMount(m) {
                m.el.classList.add('vt-modal-ov'); const $ = id => m.el.querySelector('#' + id), meter = () => { const s = strength($('vtW').value); $('vtBar2').style.width = (($('vtW').value ? s[2] : 0)) + '%'; $('vtBar2').style.background = s[1]; $('vtBarTxt2').textContent = $('vtW').value ? s[0] : ''; };
                meter(); $('vtW').addEventListener('input', meter); touch();
                $('vtEye').addEventListener('click', () => { const t = $('vtW').type === 'password'; $('vtW').type = t ? 'text' : 'password'; $('vtEye').textContent = t ? '🙈' : '👁️'; });
                $('vtGen').addEventListener('click', () => { $('vtW').value = generate(Math.max(8, Math.min(64, parseInt($('vtLen').value) || 16)), $('vtSym').checked); $('vtW').type = 'text'; $('vtEye').textContent = '🙈'; meter(); });
                $('vtForm').addEventListener('submit', e => {
                    e.preventDefault(); if (!session) { m.close(); return; }
                    const title = $('vtT').value.trim(), pw = $('vtW').value; if (!title) { $('vtFErr').textContent = 'Nama app / situs wajib diisi'; $('vtFErr').hidden = false; return; }
                    const url = $('vtL').value.trim(), rec = { id: item ? item.id : uid(), title, account: $('vtA').value.trim(), username: $('vtU').value.trim(), number: $('vtNo').value.trim(), password: pw, pin: $('vtP').value.trim(), url: /^https?:\/\//i.test(url) || !url ? url : 'https://' + url, category: catKey((m.el.querySelector('input[name=vtC]:checked') || {}).value), note: $('vtN').value.trim(), created: item ? item.created : new Date().toISOString(), updated: new Date().toISOString() };
                    if (item) session.items = session.items.map(x => x.id === item.id ? rec : x); else session.items.push(rec);
                    persist(); m.close(); render(); Mx.toast(item ? 'Data diperbarui' : 'Data disimpan');
                });
                setTimeout(() => $('vtT').focus(), 0);
            }
        });
    }

    function copySecret(text, label) {
        Mx.copy(text).then(() => { Mx.toast(`${label} disalin — dihapus dari clipboard dalam 30 detik`, 'info'); setTimeout(() => { try { navigator.clipboard.writeText(''); } catch (e) { /* abaikan */ } }, CLIP_MS); });
    }
    const find = el => { const a = el.closest('.vt-item'); return a && session ? session.items.find(x => x.id === a.dataset.id) : null; };

    const acts = {
        add: () => itemForm(null),
        addcat: () => catForm(),
        delcat: async el => {
            const row = el.closest('.vt-crow'), c = row && customOf().find(x => x.k === row.dataset.k); if (!c) return;
            const n = session.items.filter(i => i.category === c.k).length;
            if (!(await Mx.confirm(`Hapus kategori "${c.name}"?` + (n ? ` ${n} sandi di dalamnya dipindah ke Other.` : '')))) return;
            session.items.forEach(i => { if (i.category === c.k) i.category = 'other'; }); session.cats = customOf().filter(x => x.k !== c.k);
            if (ui.cat === c.k) ui.cat = ''; persist(); render(); Mx.toast('Kategori dihapus');
        },
        edit: el => { const i = find(el); if (i) itemForm(i); },
        del: async el => { const i = find(el); if (!i || !(await Mx.confirm(`Hapus sandi "${i.title}"?`))) return; session.items = session.items.filter(x => x.id !== i.id); ui.reveal.delete(i.id); persist(); render(); Mx.toast('Sandi dihapus'); },
        reveal: el => { const i = find(el); if (!i) return; if (ui.reveal.has(i.id)) ui.reveal.delete(i.id); else { ui.reveal.add(i.id); setTimeout(() => { if (ui.reveal.delete(i.id)) render(); }, 15000); } render(); },
        copy: el => { const i = find(el), f = el.dataset.f, lb = { account: 'Akun', username: 'Username', number: 'Nomor', password: 'Sandi', pin: 'PIN' }[f]; if (i && lb && i[f]) copySecret(i[f], lb); },
        'copy-pass': el => { const i = find(el); if (i) copySecret(i.password, 'Sandi'); },
        'copy-user': el => { const i = find(el); if (i) copySecret(i.username, 'Nama pengguna'); },
        cat: el => { ui.cat = el.dataset.c || ''; render(); },
        lock: () => lock('Brankas dikunci'),
        export: () => exportVault(),
        'bio-unlock': () => bioUnlock(),
        'bio-off': async () => { await bioOff(); Mx.toast('Sidik jari dimatikan'); render(); },
        'bio-on': () => bioPrompt(),
        chpass: () => changeMaster(),
        reset: () => resetVault()
    };

    function bioPrompt() {
        Mx.modal({
            title: 'Aktifkan sidik jari', size: 400, body: `<form id="vtBio" autocomplete="off"><p class="mx-muted">Masukkan kunci utama sekali untuk dikaitkan dengan sidik jari. Kunci utama tetap bisa dipakai kapan saja.</p><div class="mx-field"><label for="vtBP">Kunci utama</label><input id="vtBP" type="password" class="mx-input" required autocomplete="current-password"></div>
            <p class="vt-err" id="vtBErr" role="alert" hidden></p><button type="submit" class="mx-btn mx-btn-primary">Lanjut</button></form>`,
            onMount(m) {
                m.el.classList.add('vt-modal-ov'); const $ = id => m.el.querySelector('#' + id);
                $('vtBio').addEventListener('submit', async e => {
                    e.preventDefault(); const pass = $('vtBP').value, err = t => { $('vtBErr').textContent = t; $('vtBErr').hidden = false; };
                    try { const k = await derive(pass, unb64(D().salt)); let ok = false; try { ok = (await open(k, D().check)) === CHECK; } catch (x) { ok = false; } if (!ok) return err('Kunci utama salah'); }
                    catch (x) { return err('Gagal memeriksa kunci utama'); }
                    if (!(await bioAvailable())) return err('Sidik jari belum diatur di HP ini (Pengaturan › Keamanan)');
                    m.close(); if (await bioEnable(pass)) render();
                });
                setTimeout(() => $('vtBP').focus(), 30);
            }
        });
    }
    function changeMaster() {
        Mx.modal({
            title: 'Ubah kunci utama', size: 420, body: `<form id="vtCh" autocomplete="off"><div class="mx-field"><label for="vtO">Kunci utama saat ini</label><input id="vtO" type="password" class="mx-input" required autocomplete="current-password"></div>
            <div class="mx-field"><label for="vtN1">Kunci utama baru (min. 8 karakter)</label><input id="vtN1" type="password" class="mx-input" minlength="8" required autocomplete="new-password"></div>
            <div class="mx-field"><label for="vtN2">Ulangi kunci baru</label><input id="vtN2" type="password" class="mx-input" required autocomplete="new-password"></div>
            <p class="vt-err" id="vtCErr" role="alert" hidden></p><button type="submit" class="mx-btn mx-btn-primary">Ganti kunci</button></form>`,
            onMount(m) {
                m.el.classList.add('vt-modal-ov'); const $ = id => m.el.querySelector('#' + id), err = t => { $('vtCErr').textContent = t; $('vtCErr').hidden = false; };
                $('vtCh').addEventListener('submit', async e => {
                    e.preventDefault(); if (!session) return m.close();
                    if ($('vtN1').value.length < 8) return err('Kunci baru minimal 8 karakter'); if ($('vtN1').value !== $('vtN2').value) return err('Ulangi kunci baru dengan sama persis');
                    try {
                        const old = await derive($('vtO').value, unb64(D().salt)); let ok = false; try { ok = (await open(old, D().check)) === CHECK; } catch (x) { ok = false; }
                        if (!ok) return err('Kunci utama saat ini salah');
                        const salt = crypto.getRandomValues(new Uint8Array(16)), key = await derive($('vtN1').value, salt);
                        D().salt = b64(salt); D().check = await seal(key, CHECK); session.key = key; session.salt = D().salt; await persist(); await bioOff(); m.close(); Mx.toast('Kunci utama diganti' + (NB() ? ' — aktifkan sidik jari lagi' : '')); render();
                    } catch (x) { err('Gagal mengganti kunci'); }
                });
            }
        });
    }
    function resetVault() {
        Mx.modal({
            title: 'Reset brankas', size: 420, body: `<p class="mx-muted">Semua sandi di brankas ini akan <b>dihapus permanen</b> (di perangkat ini dan di akun). Tidak bisa dibatalkan. Ketik <b>HAPUS</b> untuk melanjutkan.</p>
            <input id="vtRst" class="mx-input" autocomplete="off" aria-label="Ketik HAPUS"><button type="button" class="mx-btn mx-btn-danger" id="vtRstGo" style="margin-top:.75rem">Hapus semua</button>`,
            onMount(m) {
                m.el.classList.add('vt-modal-ov');
                m.el.querySelector('#vtRstGo').addEventListener('click', () => {
                    if (m.el.querySelector('#vtRst').value.trim() !== 'HAPUS') return Mx.toast('Ketik HAPUS dengan huruf besar', 'error');
                    session = null; clearTimeout(idleT); bioOff(); AppModules.get(KEY).salt = ''; D().check = null; D().data = null; AppModules.changed(KEY); m.close(); render(); Mx.toast('Brankas direset');
                });
            }
        });
    }

    // ----- aksi form setup / buka -----
    async function onSubmit(e) {
        if (e.target.id === 'vtSetup') {
            e.preventDefault(); const p1 = root().querySelector('#vtP1').value, p2 = root().querySelector('#vtP2').value, err = root().querySelector('#vtErr');
            const bad = t => { err.textContent = t; err.hidden = false; };
            if (p1.length < 8) return bad('Kunci utama minimal 8 karakter'); if (p1 !== p2) return bad('Pengulangan kunci tidak sama'); if (!root().querySelector('#vtAgree').checked) return bad('Centang pernyataan di atas dulu');
            const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Membuat…';
            try { await setup(p1); render(); Mx.toast('Brankas dibuat'); } catch (x) { console.error(x); bad('Gagal membuat brankas'); btn.disabled = false; btn.textContent = 'Buat Brankas'; }
        } else if (e.target.id === 'vtUnlock') {
            e.preventDefault(); const inp = root().querySelector('#vtPass'), err = root().querySelector('#vtErr'), bad = t => { err.textContent = t; err.hidden = false; inp.value = ''; inp.focus(); };
            if (Date.now() < ui.lockUntil) return bad(`Terlalu banyak percobaan, tunggu ${Math.ceil((ui.lockUntil - Date.now()) / 1000)} detik`);
            const btn = root().querySelector('#vtGo'); btn.disabled = true; btn.textContent = 'Membuka…';
            try { const pw = inp.value; await unlock(pw); ui.fails = 0; render(); if (NB() && !bioOn() && !ui.bioAsked) { ui.bioAsked = true; if (await bioAvailable() && await Mx.confirm('Buka Brankas dengan sidik jari lain kali?')) { if (await bioEnable(pw)) render(); } } }
            catch (x) {
                btn.disabled = false; btn.textContent = 'Buka';
                if (x.message === 'salah') { ui.fails++; if (ui.fails >= 5) { ui.lockUntil = Date.now() + 10000; ui.fails = 0; bad('Kunci utama salah. Terlalu banyak percobaan — tunggu 10 detik.'); } else bad('Kunci utama salah'); }
                else bad('Isi brankas tidak bisa dibaca (data rusak)');
            }
        }
    }

    AppModules.register(KEY, {
        label: 'Brankas Sandi', views: ['vault-home'], normalize, validate,
        init() {
            const r = root(); if (!r) return;
            Mx.delegate(r, acts, { input: e => { touch(); if (e.target.id === 'vtQ') { ui.q = e.target.value; render(); } if (e.target.id === 'vtP1') { const s = strength(e.target.value); const bar = r.querySelector('#vtBar'); bar.style.width = (e.target.value ? s[2] : 0) + '%'; bar.style.background = s[1]; r.querySelector('#vtBarTxt').textContent = e.target.value ? s[0] : ''; } }, keydown: touch });
            r.addEventListener('submit', onSubmit); r.addEventListener('click', touch);
            r.addEventListener('change', e => { if (e.target.id === 'vtImp') { const f = e.target.files && e.target.files[0]; e.target.value = ''; importVault(f); } });
            document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('vt-logo')) { const sp = document.createElement('span'); sp.className = 'vt-logo-emoji ' + t.className.replace('vt-logo', '').trim(); sp.textContent = t.dataset.fb || '🔖'; sp.setAttribute('aria-hidden', 'true'); t.replaceWith(sp); } }, true); // offline / diblokir → emoji
            document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (session && hiddenAt && Date.now() - hiddenAt > AWAY_MS) lock('Brankas dikunci karena aplikasi lama ditinggalkan'); });
        },
        show() { render(); if (!session && bioOn() && !ui.bioTried && hasCrypto()) { ui.bioTried = true; setTimeout(() => { if (!session && root() && root().classList.contains('active')) bioUnlock(); }, 350); } },
        refresh() { // data berubah dari akun/perangkat lain, atau ganti akun
            if (session && (session.uid !== curUid() || D().salt !== session.salt)) { lock(session.uid !== curUid() ? '' : 'Kunci utama diganti di perangkat lain — brankas dikunci'); return; }
            if (session && D().data && D().data.ct !== session.lastCt) { // isi diubah di perangkat lain: baca ulang
                const s = session, p = D().data; open(s.key, p).then(t => { if (session === s) { const pl = parsePayload(JSON.parse(t)); s.cats = pl.cats; s.items = pl.items.filter(i => i && typeof i === 'object' && i.id).map(i => Object.assign(i, { category: catKey(i.category) })); s.lastCt = p.ct; render(); } }).catch(() => lock('Isi brankas berubah — buka kembali'));
            }
            const r = root(); if (r && r.classList.contains('active') && !document.querySelector('.vt-modal-ov')) render();
        },
        isBusy: () => !!document.querySelector('.vt-modal-ov'),
        _test: { generate, strength }
    });
})();
