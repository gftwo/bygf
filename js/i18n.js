/* ==========================================================================
   BAHASA (ID / EN) — v13
   Cara kerja: teks sumber aplikasi tetap bahasa Indonesia. Saat bahasa = English, semua teks yang tampil
   (isi halaman, placeholder, title, aria-label, toast, dialog) dicocokkan persis dengan kamus di js/i18n/en-*.js,
   lalu diganti. Teks yang belum ada di kamus tetap tampil Indonesia (tidak pernah kosong/rusak).
   Kembali ke Indonesia memulihkan teks asli. Pilihan bahasa disimpan di settings.lang (ikut akun) dan localStorage.
   ========================================================================== */
(function () {
    'use strict';
    const LS = 'bygf.lang', ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
    const DICT = Object.create(null), PATTERNS = [];
    let lang = 'id', titleId = null;
    const origText = new WeakMap(), origAttr = new WeakMap(), ours = new WeakMap();

    const norm = s => String(s).replace(/\s+/g, ' ').trim();
    const MONTHS = { Januari: 'January', Februari: 'February', Maret: 'March', April: 'April', Mei: 'May', Juni: 'June', Juli: 'July', Agustus: 'August', September: 'September', Oktober: 'October', November: 'November', Desember: 'December', Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', Agu: 'Aug', Agt: 'Aug', Sep: 'Sep', Okt: 'Oct', Nov: 'Nov', Des: 'Dec', Jun: 'Jun', Jul: 'Jul' };
    const DAYS = { Senin: 'Monday', Selasa: 'Tuesday', Rabu: 'Wednesday', Kamis: 'Thursday', "Jum'at": 'Friday', Jumat: 'Friday', Sabtu: 'Saturday', Minggu: 'Sunday', SEN: 'MON', SEL: 'TUE', RAB: 'WED', KAM: 'THU', JUM: 'FRI', SAB: 'SAT', MIN: 'SUN' };

    function dateWords(s) { // bulan/hari hanya diganti bila berdampingan dengan angka (tanggal) atau koma setelah nama hari
        let out = s.replace(/\b(\d{1,2})(\s+)(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember|Jan|Feb|Mar|Apr|Agu|Agt|Sep|Okt|Nov|Des|Jun|Jul)\b(?:\s+(\d{4}))?/g, (m, d, sp, mo, y) => `${MONTHS[mo]} ${d}${y ? ', ' + y : ''}`);
        out = out.replace(/\b(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})\b/g, (m, mo, y) => `${MONTHS[mo]} ${y}`);
        out = out.replace(/\b(Senin|Selasa|Rabu|Kamis|Jum'at|Jumat|Sabtu|Minggu),/g, (m, d) => DAYS[d] + ',');
        return out;
    }

    function translate(str) {
        if (lang !== 'en' || !str) return str;
        const n = norm(str); if (!n) return str;
        let hit = DICT[n];
        if (hit === undefined) { for (const [re, fn] of PATTERNS) { const m = re.exec(n); if (m) { hit = typeof fn === 'function' ? fn(...m.slice(1)) : n.replace(re, fn); break; } } }
        if (hit === undefined) { const d = dateWords(n); if (d !== n) hit = d; }
        if (hit === undefined) return str;
        const lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0];
        return lead + hit + trail;
    }

    const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE']);
    function doText(node) {
        const cur = node.nodeValue;
        if (ours.get(node) === cur) { if (lang === 'id') { node.nodeValue = origText.get(node); ours.delete(node); } return; }
        if (lang !== 'en') return;
        const p = node.parentElement, forced = p && p.getAttribute && p.getAttribute('data-en');   // data-en: terjemahan khusus bila satu kata Indonesia punya dua arti
        const t = forced ? node.nodeValue.replace(norm(cur), forced) : translate(cur);
        if (t !== cur) { origText.set(node, cur); ours.set(node, t); node.nodeValue = t; }
    }
    function doAttrs(el) {
        ATTRS.forEach(a => {
            if (!el.hasAttribute(a)) return;
            let rec = origAttr.get(el); const cur = el.getAttribute(a);
            if (rec && rec[a] && rec[a].ours === cur) { if (lang === 'id') { el.setAttribute(a, rec[a].orig); delete rec[a]; } return; }
            if (lang !== 'en') return;
            const t = translate(cur);
            if (t !== cur) { if (!rec) origAttr.set(el, rec = {}); rec[a] = { orig: cur, ours: t }; el.setAttribute(a, t); }
        });
    }
    function walk(root) {
        if (!root) return;
        if (root.nodeType === 3) { if (root.parentNode && !SKIP.has(root.parentNode.nodeName)) doText(root); return; }
        if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
        doAttrs(root);
        const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeType === 1 && SKIP.has(n.nodeName)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
        let n; while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
    }

    // Perubahan DOM dikumpulkan lalu diproses sekali per frame supaya tidak berat.
    let queue = new Set(), scheduled = false;
    const flush = () => { scheduled = false; const q = queue; queue = new Set(); obs && obs.disconnect(); q.forEach(n => { if (n.isConnected !== false) walk(n); }); observe(); };
    const schedule = n => { queue.add(n); if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(flush); } };
    let obs = null;
    function observe() { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }
    function start() {
        obs = new MutationObserver(list => list.forEach(m => {
            if (m.type === 'childList') m.addedNodes.forEach(schedule);
            else if (m.type === 'characterData') schedule(m.target);
            else schedule(m.target);
        }));
        observe(); if (lang === 'en') walk(document.body);
    }

    function setLang(l, save = true) {
        lang = l === 'en' ? 'en' : 'id';
        try { localStorage.setItem(LS, lang); } catch (e) { /* abaikan */ }
        document.documentElement.setAttribute('lang', lang);
        if (save && window.App && App.State && App.State.settings) { App.State.settings.lang = lang; try { App.DB.save(); } catch (e) { /* ditangani DB layer */ } }
        const sel = document.getElementById('setLang'); if (sel) sel.value = lang;
        if (document.body) { obs && obs.disconnect(); walk(document.body); if (titleId === null) titleId = document.title; document.title = lang === 'en' ? translate(titleId) : titleId; observe(); }
        document.dispatchEvent(new CustomEvent('bygf:lang', { detail: lang }));
    }
    // Dipanggil setelah pengaturan akun dimuat dari server: bahasa akun mengalahkan bahasa lokal.
    function syncFromSettings() { const s = window.App && App.State && App.State.settings; if (s && (s.lang === 'en' || s.lang === 'id') && s.lang !== lang) setLang(s.lang, false); }

    // Kunci berisi § = bagian dinamis (angka, nama, tanggal): dicocokkan sebagai pola, § di terjemahan diisi ulang dengan isi aslinya.
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    function add(map) {
        Object.keys(map).forEach(k => {
            const key = norm(k);
            if (key.indexOf('§') < 0) { DICT[key] = map[k]; return; }
            const re = new RegExp('^' + key.split(/§+/).map(esc).join('(.+?)') + '$');
            const val = map[k];
            PATTERNS.push([re, (...g) => { let i = 0; return val.replace(/§/g, () => { const v = g[i++]; return v === undefined ? '' : translate(v); }); }]);
        });
    }
    function pattern(re, out) { PATTERNS.push([re, out]); }

    try { lang = localStorage.getItem(LS) === 'en' ? 'en' : 'id'; } catch (e) { /* abaikan */ }
    document.documentElement.setAttribute('lang', lang);
    window.I18n = { t: translate, add, pattern, setLang, syncFromSettings, get lang() { return lang; }, coverage: () => Object.keys(DICT).length };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
