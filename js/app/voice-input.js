import { App } from './core.js';
import { parseVoice } from './voice-parse.js';

// Catat dengan suara / teks bebas. Hasil parsing hanya draf; tidak ada yang tersimpan sebelum pengguna menekan "Simpan".
App.Voice = {
    drafts: [],
    rec: null,
    listening: false,
    _base: '',

    esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    today() { return App.Utils.todayISO ? App.Utils.todayISO() : new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); },
    categories() { return [...App.Config.DefaultCategories, ...(App.State.customCategories || [])]; },
    accountOptions(sel) {
        const opts = [['cash', '💵 Cash / Tunai'], ['saldo', '🪪 Saldo (umum)'], ...App.UI.SUB_WALLETS.map(w => ['saldo:' + w.key, `${w.icon} ${w.label}`])];
        return opts.map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${l}</option>`).join('');
    },
    SpeechCtor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; },

    ensureModal() {
        if (document.getElementById('voiceModal')) return;
        const m = document.createElement('div');
        m.id = 'voiceModal'; m.className = 'modal-overlay'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Catat dengan suara');
        m.innerHTML = `<div class="modal-content">
            <div class="modal-header"><h2 class="brand-h2"><span data-bylogo="24"></span>🎤 Catat dengan Suara</h2><button type="button" class="modal-close" data-v="close" aria-label="Tutup">&times;</button></div>
            <p class="text-xs text-muted" style="margin-bottom:.6rem;">Ucapkan atau ketik, misalnya: <i>"hari ini beli kopi 25 ribu pakai dana, transfer dari seabank ke gopay 500 ribu"</i>. Hasilnya bisa dicek dulu sebelum disimpan.</p>
            <textarea id="voiceText" class="vc-text" rows="3" placeholder="Ketik di sini, atau ketuk 🎤 di keyboard / tombol di bawah"></textarea>
            <div class="vc-actions">
                <button type="button" class="btn btn-outline" id="voiceMic" data-v="mic">🎤 Bicara</button>
                <button type="button" class="btn btn-primary" data-v="parse">Proses</button>
            </div>
            <p class="text-xs text-muted" id="voiceHint" style="margin:.4rem 0 0;"></p>
            <div id="voiceDrafts" style="margin-top:.8rem;"></div>
            <div id="voiceFooter" style="display:none; margin-top:.5rem;"><button type="button" class="btn btn-primary" style="width:100%;" data-v="commit">✅ Simpan <span id="voiceCount">0</span> Catatan</button></div>
        </div>`;
        m.addEventListener('click', e => { if (e.target === m) return this.close(); const b = e.target.closest('[data-v]'); if (b) this.act(b.dataset.v, b); });
        m.addEventListener('input', e => this.onEdit(e));
        m.addEventListener('change', e => this.onEdit(e));
        document.body.appendChild(m);
    },

    open() {
        this.ensureModal(); this.drafts = [];
        document.getElementById('voiceText').value = '';
        document.getElementById('voiceDrafts').innerHTML = ''; document.getElementById('voiceFooter').style.display = 'none';
        const supported = !!this.SpeechCtor();
        document.getElementById('voiceMic').style.display = supported ? '' : 'none';
        document.getElementById('voiceHint').textContent = supported ? '' : 'Mikrofon di sini belum didukung di perangkat/aplikasi ini. Gunakan ikon 🎤 di keyboard HP untuk mendikte, lalu tekan Proses.';
        App.UI.showModal('voiceModal');
        setTimeout(() => document.getElementById('voiceText').focus(), 150);
    },
    close() { this.stop(); App.UI.closeModal('voiceModal'); },

    act(a, el) {
        if (a === 'close') this.close();
        else if (a === 'mic') this.listening ? this.stop() : this.start();
        else if (a === 'parse') this.parse();
        else if (a === 'commit') this.commit();
        else if (a === 'rm') { this.drafts.splice(Number(el.dataset.i), 1); this.render(); }
        else if (a === 'type') { const d = this.drafts[Number(el.dataset.i)]; if (d) { this.setType(d, el.dataset.t); this.render(); } }
    },

    start() {
        const C = this.SpeechCtor(); if (!C) return;
        const ta = document.getElementById('voiceText'), hint = document.getElementById('voiceHint'), btn = document.getElementById('voiceMic');
        this._base = ta.value.trim() ? ta.value.trim() + ' ' : '';
        const r = this.rec = new C();
        r.lang = 'id-ID'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
        r.onstart = () => { this.listening = true; btn.textContent = '⏹ Berhenti'; hint.textContent = 'Mendengarkan… silakan bicara.'; };
        r.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; ta.value = this._base + t; };
        r.onerror = ev => {
            const msg = { 'not-allowed': 'Izin mikrofon ditolak. Izinkan mikrofon di pengaturan browser.', 'service-not-allowed': 'Izin mikrofon ditolak.', 'no-speech': 'Tidak terdengar suara. Coba lagi.', 'network': 'Butuh internet untuk mengenali suara.', 'audio-capture': 'Mikrofon tidak ditemukan.' }[ev.error];
            hint.textContent = msg || 'Gagal mengenali suara. Coba lagi atau ketik manual.';
        };
        r.onend = () => { this.listening = false; this.rec = null; btn.textContent = '🎤 Bicara'; if (hint.textContent.startsWith('Mendengarkan')) hint.textContent = ''; if (ta.value.trim()) this.parse(); };
        try { r.start(); } catch (e) { hint.textContent = 'Mikrofon belum bisa dipakai. Coba lagi.'; this.listening = false; }
    },
    stop() { if (this.rec) { try { this.rec.stop(); } catch (e) { /* abaikan */ } } },

    parse() {
        const text = document.getElementById('voiceText').value.trim();
        if (!text) return App.UI.showToast('Ucapkan atau ketik dulu ya', 'error');
        this.drafts = parseVoice(text, { today: this.today(), categories: this.categories(), wallets: App.UI.customWallets() });
        if (!this.drafts.length) document.getElementById('voiceHint').textContent = 'Belum ada nominal yang terbaca. Sebutkan jumlahnya, mis. "25 ribu".';
        else document.getElementById('voiceHint').textContent = '';
        this.render();
    },

    setType(d, t) {
        if (d.type === t) return;
        if (t === 'transfer') { d.from = d.account && d.account !== 'cash' ? d.account : ''; d.to = ''; d.category = ''; }
        else { if (d.type === 'transfer') { d.account = d.from || d.to || 'cash'; d.category = d.category || 'lainnya'; } }
        d.type = t; d.warn = [];
    },

    render() {
        const box = document.getElementById('voiceDrafts'), foot = document.getElementById('voiceFooter'), e = this.esc;
        box.innerHTML = this.drafts.map((d, i) => {
            const tb = (t, l) => `<button type="button" class="${d.type === t ? 'on' : ''}" data-v="type" data-i="${i}" data-t="${t}">${l}</button>`;
            const f = (field, label, html) => `<div><label class="text-xs text-muted">${label}</label>${html}</div>`;
            const dataAttr = field => `data-i="${i}" data-f="${field}"`;
            const body = d.type === 'transfer'
                ? f('from', 'Dari', `<select ${dataAttr('from')}><option value="">— pilih —</option>${this.accountOptions(d.from)}</select>`) + f('to', 'Ke', `<select ${dataAttr('to')}><option value="">— pilih —</option>${this.accountOptions(d.to)}</select>`)
                : f('account', 'Akun', `<select ${dataAttr('account')}>${this.accountOptions(d.account)}</select>`) + f('category', 'Kategori', `<select ${dataAttr('category')}>${this.categories().map(c => `<option value="${e(c.id)}"${c.id === d.category ? ' selected' : ''}>${e(c.icon)} ${e(c.name)}</option>`).join('')}</select>`);
            return `<div class="scan-draft-card"><div class="scan-draft-body">
                <div class="scan-type-mini" style="margin-top:0;">${tb('out', '⬆ Keluar')}${tb('in', '⬇ Masuk')}${tb('transfer', '⇄ Transfer')}</div>
                ${d.warn.map(w => `<div class="scan-draft-status warn" style="margin-top:.5rem;">⚠ ${e(w)}</div>`).join('')}
                <div class="scan-draft-grid">${f('amount', 'Nominal (Rp)', `<input type="text" inputmode="numeric" ${dataAttr('amount')} value="${d.amount ? Number(d.amount).toLocaleString('id-ID') : ''}">`)}${f('date', 'Tanggal', `<input type="date" ${dataAttr('date')} value="${e(d.date)}">`)}${body}</div>
                <input type="text" ${dataAttr('note')} style="width:100%; margin-top:.5rem; font-size:.82rem; padding:.5rem .6rem;" placeholder="Keterangan" value="${e(d.note)}">
            </div><button type="button" class="scan-draft-remove" data-v="rm" data-i="${i}" aria-label="Buang">✕</button></div>`;
        }).join('');
        foot.style.display = this.drafts.length ? 'block' : 'none';
        document.getElementById('voiceCount').textContent = this.drafts.length;
    },

    onEdit(ev) {
        const el = ev.target, f = el.dataset && el.dataset.f; if (!f) return;
        const d = this.drafts[Number(el.dataset.i)]; if (!d) return;
        if (f === 'amount') { d.amount = App.Utils.parseCurrency(el.value); el.value = d.amount ? d.amount.toLocaleString('id-ID') : ''; }
        else d[f] = el.value;
    },

    validate(d) {
        if (!d.amount || d.amount <= 0) return 'nominal belum diisi';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) return 'tanggal belum valid';
        if (d.type === 'transfer') {
            if (!d.from || !d.to) return 'dompet asal/tujuan belum dipilih';
            if (d.from === d.to) return 'dompet asal dan tujuan harus berbeda';
        }
        return '';
    },

    commit() {
        if (App.State.isLoading) return App.UI.showToast('Data masih dimuat, tunggu sebentar ya', 'error');
        if (!this.drafts.length) return;
        for (let i = 0; i < this.drafts.length; i++) { const err = this.validate(this.drafts[i]); if (err) return App.UI.showToast(`Catatan ${i + 1}: ${err}`, 'error'); }
        const split = v => v === 'cash' ? { acc: 'cash', sub: null } : { acc: 'saldo', sub: v.includes(':') ? v.split(':')[1] : null };
        let nTx = 0, nTf = 0, seq = 0;
        this.drafts.forEach(d => {
            const id = Date.now() + (seq++);
            if (d.type === 'transfer') {
                const a = split(d.from), b = split(d.to);
                App.State.transfers.push({ id, dari: a.acc, ke: b.acc, dariSubWallet: a.sub, keSubWallet: b.sub, jumlah: d.amount, tanggal: d.date, catatan: (d.note || '').trim() }); nTf++;
            } else {
                const a = split(d.account);
                App.State.transactions.push({ id, tanggal: d.date, jenisAkun: a.acc, subWallet: a.sub, pemasukan: d.type === 'in' ? d.amount : 0, pengeluaran: d.type === 'out' ? d.amount : 0, kategori: d.category || 'lainnya', keterangan: (d.note || '').trim(), excludeFromBudget: false }); nTx++;
            }
        });
        App.DB.save(); App.UI.renderAll();
        App.UI.showToast(`✅ ${nTx + nTf} catatan disimpan${nTf ? ` (${nTf} transfer)` : ''}`, 'success');
        this.drafts = []; this.close();
    }
};
