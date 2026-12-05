// Pengurai kalimat bahasa Indonesia → draf transaksi (fungsi murni, tanpa akses DOM/App agar mudah diuji).
// Contoh: "hari ini beli kopi 25 ribu pakai dana, transfer dari seabank ke gopay 500 ribu"
// Hasilnya hanya DRAF; pengguna selalu memverifikasi di pratinjau sebelum disimpan.

const UNITS = { nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11 };
const MULT = { puluh: 10, ratus: 100, ribu: 1e3, juta: 1e6, miliar: 1e9, belas: 10 };
const SE = { seratus: 100, seribu: 1e3, sejuta: 1e6, sepuluh: 10, sebelas: 11, semiliar: 1e9 };
const isNumTok = t => /^\d+(\.\d+)?$/.test(t) || t in UNITS || t in MULT || t in SE || t === 'setengah';

export const ACCOUNTS = [
    { v: 'saldo:seabank', re: /\b(?:sea\s?bank|seabank|sea)\b/ },
    { v: 'saldo:krombank', re: /\b(?:krom\s?bank|krombank|krom)\b/ },
    { v: 'saldo:gopay', re: /\b(?:go\s?pay|gopay|gojek)\b/ },
    { v: 'saldo:dana', re: /\bdana\b/ },
    { v: 'saldo:shopeepay', re: /\b(?:shopee\s?pay|shopeepay|spay)\b/ },
    { v: 'cash', re: /\b(?:cash|tunai|dompet|kas)\b/ },
    { v: 'saldo', re: /\b(?:saldo|rekening|atm|bca|bni|bri|mandiri|jago|cimb|permata|btn|bsi|ovo|linkaja|jenius|blu|bank)\b/, generic: true }
];
const SRC_PREP = /^(?:dari|dr|via|pakai|pake|lewat|dengan|menggunakan|pakek|memakai)$/;
const DST_PREP = /^(?:ke|kepada|masuk|ke\s?dalam|jadi)$/;
const TRANSFER_RE = /\b(?:transfer|tf|trf|pindah\w*|mutasi|top\s?up|topup|isi\s+saldo|isi\s+ulang|tarik|setor)\b/;
const INCOME_RE = /\b(?:gaji|terima|menerima|diterima|dapat|dapet|mendapat|masuk|pemasukan|bonus|dikasih|dikirimi|kiriman|uang\s+saku|cashback|jual|menjual|laku|dibayar|honor|thr|refund|pencairan)\b/;
const CAT_KW = {
    jajan: /\b(?:kopi|ngopi|makan|minum|jajan|boba|snack|cemilan|nasi|bakso|mie|mi|soto|ayam|gorengan|kue|roti|es|teh|warung|kantin|sarapan|gofood|grabfood|shopeefood|cafe|kafe|seblak|martabak|pizza|burger)\b/,
    shopping: /\b(?:belanja|shopping|baju|celana|sepatu|tas|topi|jaket|kaos|tokopedia|shopee|lazada|skincare|parfum|aksesoris)\b/,
    gift: /\b(?:kado|hadiah|gift|traktir|sumbangan|amplop)\b/,
    uang_mingguan: /\b(?:uang\s+mingguan|jatah\s+mingguan|mingguan)\b/
};
const STOP = new Set(['aku', 'saya', 'gue', 'gw', 'tadi', 'barusan', 'udah', 'sudah', 'telah', 'tolong', 'catat', 'catatkan', 'tambah', 'tambahkan', 'mau', 'ya', 'yah', 'dong', 'sih', 'lagi', 'hari', 'ini', 'pagi', 'siang', 'sore', 'malam', 'sebesar', 'senilai', 'sebanyak', 'rp', 'rupiah', 'sebuah', 'cuma', 'hanya', 'tuh', 'nih', 'aja', 'saja', 'yang', 'uang', 'dan', 'lalu', 'terus', 'kemudian']);

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const shiftDate = (s, n) => { const d = fromIso(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

function normalize(text) {
    let s = ' ' + String(text || '').toLowerCase().replace(/[“”"']/g, ' ').replace(/\brp\.?\s*/g, '').replace(/\s+/g, ' ') + ' ';
    s = s.replace(/\b(\d{1,2}) hari (?:yang )?lalu\b/g, '$1 harilalu').replace(/\b(?:seminggu|satu minggu|minggu) (?:yang )?lalu\b/g, 'minggulalu');   // lindungi "lalu" agar tidak dianggap pemisah klausa
    s = s.replace(/(\d)\s*(?:k|rb)\b/g, '$1 ribu').replace(/(\d)\s*jt\b/g, '$1 juta');
    s = s.replace(/\b\d{1,3}(?:[.,]\d{3})+(?![\d])(?!\s*(?:ribu|juta|miliar))/g, m => m.replace(/[.,]/g, ''));   // 1.500.000 → 1500000
    s = s.replace(/(\d),(\d)/g, '$1.$2');                                                                       // 2,5 → 2.5
    return s;
}

// Tanggal: kembalikan tanggal yang disebut (atau null) dan teks tanpa frasa tanggal.
function extractDate(s, today) {
    let date = null;
    const take = (re, fn) => { const m = s.match(re); if (m) { date = fn(m); s = s.replace(re, ' '); } };
    take(/\b(?:kemarin lusa|lusa kemarin)\b/, () => shiftDate(today, -2));
    if (!date) take(/\b(\d{1,2}) harilalu\b/, m => shiftDate(today, -Number(m[1])));
    if (!date) take(/\bminggulalu\b/, () => shiftDate(today, -7));
    if (!date) take(/\bkemarin(?: (?:pagi|siang|sore|malam))?\b/, () => shiftDate(today, -1));
    if (!date) take(/\btanggal (\d{1,2})\b/, m => {
        const d = Number(m[1]); if (d < 1 || d > 31) return null;
        let [y, mo] = today.split('-').map(Number), cand = `${y}-${pad(mo)}-${pad(d)}`;
        if (cand > today) { mo -= 1; if (!mo) { mo = 12; y -= 1; } cand = `${y}-${pad(mo)}-${pad(d)}`; }
        return new Date(cand + 'T00:00:00Z').getUTCDate() === d ? cand : null;
    });
    if (!date) take(/\b(?:hari ini|tadi(?: (?:pagi|siang|sore|malam))?|barusan|baru saja)\b/, () => today);
    return { date, text: s };
}

// Jumlah uang: kumpulkan "run" token angka, pilih yang terbesar yang masuk akal.
function parseRun(run) {
    let total = 0, cur = 0, any = false;
    for (const t of run) {
        if (/^\d/.test(t)) { cur += parseFloat(t); any = true; }
        else if (t === 'seribu') { total += 1e3; any = true; }
        else if (t === 'sejuta') { total += 1e6; any = true; }
        else if (t === 'semiliar') { total += 1e9; any = true; }
        else if (t in SE) { cur += SE[t]; any = true; }
        else if (t === 'setengah') { cur += 0.5; any = true; }
        else if (t in UNITS) { cur += UNITS[t]; any = true; }
        else if (t === 'belas') cur += 10;
        else if (t === 'puluh') cur = (cur || 1) * 10;
        else if (t === 'ratus') cur = (cur || 1) * 100;
        else if (t in MULT) { total += (cur || 1) * MULT[t]; cur = 0; any = true; }
    }
    return any ? Math.round(total + cur) : 0;
}
function findAmount(tokens) {
    let best = null, i = 0;
    while (i < tokens.length) {
        if (!isNumTok(tokens[i])) { i++; continue; }
        let j = i; while (j < tokens.length && isNumTok(tokens[j])) j++;
        const run = tokens.slice(i, j), val = parseRun(run);
        const hasMult = run.some(t => t in MULT && t !== 'belas' || t in SE && SE[t] >= 100 || t === 'setengah');
        const plausible = val >= 1000 || (hasMult && val >= 100);
        if (plausible && (!best || val > best.val)) best = { val, i, j };
        i = j;
    }
    return best;
}

// Pecah kalimat panjang menjadi klausa; klausa tanpa angka digabung ke klausa berikutnya.
function splitClauses(s) {
    const parts = s.split(/\s*(?:[,;.!?]|\blalu\b|\bterus\b|\bkemudian\b|\bsetelah itu\b|\bhabis itu\b|\bdan\b)\s+/).map(x => x.trim()).filter(Boolean);
    const hasAmt = p => !!findAmount(p.split(' '));
    const out = []; let carry = '';
    for (const p of parts) {
        const merged = (carry ? carry + ' ' : '') + p;
        if (hasAmt(merged) || hasAmt(p)) { out.push(merged); carry = ''; } else carry = merged;
    }
    if (carry) { if (out.length) out[out.length - 1] += ' ' + carry; else out.push(carry); }
    return out;
}

function findAccounts(tokens, accounts) {
    const found = [];
    for (let i = 0; i < tokens.length; i++) {
        for (const a of accounts) {
            let len = 0;
            for (const n of [2, 1]) { const w = tokens.slice(i, i + n).join(' '); const m = w.match(a.re); if (m && m.index === 0 && m[0].length === w.length) { len = n; break; } }
            if (!len) continue;
            let role = null, from = i;
            const p1 = tokens[i - 1], p2 = tokens[i - 2];
            if (p1 && SRC_PREP.test(p1)) { role = 'src'; from = i - 1; }
            else if (p1 && DST_PREP.test(p1)) { role = 'dst'; from = i - 1; }
            else if (p1 === 'dalam' && p2 === 'ke') { role = 'dst'; from = i - 2; }
            found.push({ v: a.v, generic: !!a.generic, label: tokens.slice(i, i + len).join(' '), role, from, to: i + len });
            i += len - 1; break;
        }
    }
    return found;
}

function categorize(text, categories) {
    for (const c of categories || []) { const n = String(c.name || '').toLowerCase().trim(); if (n.length >= 3 && new RegExp('(?:^|\\s)' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:\\s|$)').test(text)) return c.id; }
    for (const [id, re] of Object.entries(CAT_KW)) if (re.test(text)) return id;
    return 'lainnya';
}

export function parseVoice(text, opts = {}) {
    const today = opts.today, categories = opts.categories || [];
    // Dompet kustom dikenali lewat namanya; disisipkan sebelum akun umum (BCA, bank, dst.) agar didahulukan.
    const custom = (opts.wallets || []).filter(w => w && w.key && w.label).map(w => ({ v: 'saldo:' + w.key, re: new RegExp('\\b' + String(w.label).toLowerCase().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s?') + '\\b') }));
    const accounts = [...ACCOUNTS.filter(a => !a.generic), ...custom, ...ACCOUNTS.filter(a => a.generic)];
    const drafts = []; let stickyDate = today;
    for (const clauseRaw of splitClauses(normalize(text))) {
        const { date, text: noDate } = extractDate(' ' + clauseRaw + ' ', today);
        if (date) stickyDate = date;
        const tokens = noDate.split(' ').filter(Boolean);
        const amt = findAmount(tokens); if (!amt) continue;
        const used = new Array(tokens.length).fill(false);
        for (let k = amt.i; k < amt.j; k++) used[k] = true;
        let accs = findAccounts(tokens, accounts).filter(a => !(a.from < amt.j && a.to > amt.i));
        accs.forEach(a => { for (let k = a.from; k < a.to; k++) used[k] = true; });
        const joined = tokens.join(' '), hasTransfer = TRANSFER_RE.test(joined), isIncome = INCOME_RE.test(joined);
        let src = accs.find(a => a.role === 'src'), dst = accs.find(a => a.role === 'dst');
        const free = accs.filter(a => !a.role);
        if (hasTransfer && free.length) { if (!src && (dst || free.length > 1)) src = free.shift(); if (!dst && free.length) dst = free.shift(); }
        const loose = free.filter(a => a !== src && a !== dst)[0];
        const tarik = /\b(?:tarik|ambil)\b/.test(joined) && /\b(?:tunai|cash)\b/.test(joined);
        const setor = /\bsetor\b/.test(joined) && /\b(?:tunai|cash)\b/.test(joined);
        const d = { date: stickyDate, amount: amt.val, note: '', category: categorize(joined, categories), warn: [] };
        let type;
        if (tarik) { type = 'transfer'; dst = { v: 'cash', generic: false }; if (src && src.v === 'cash') src = null; src = src || (loose && loose.v !== 'cash' ? loose : null); }
        else if (setor) { type = 'transfer'; src = { v: 'cash', generic: false }; if (dst && dst.v === 'cash') dst = null; dst = dst || (loose && loose.v !== 'cash' ? loose : null); }
        else if (src && dst) type = 'transfer';
        else if (hasTransfer && dst && !isIncome) type = 'transfer';
        else type = isIncome ? 'in' : 'out';
        d.type = type;
        if (type === 'transfer') {
            d.from = src ? src.v : ''; d.to = dst ? dst.v : '';
            if (!src) d.warn.push('Dompet asal belum jelas — pilih dulu.');
            if (!dst) d.warn.push('Dompet tujuan belum jelas — pilih dulu.');
            [src, dst].forEach(a => { if (a && a.generic && a.label && !/^(saldo|rekening)$/.test(a.label)) d.warn.push(`"${a.label.toUpperCase()}" tidak ada sebagai dompet — pilih dompet yang sesuai.`); });
            d.category = '';
        } else {
            const acc = src || dst || loose;
            d.account = acc ? acc.v : 'cash';
            if (!acc) d.warn.push('Akun tidak disebut — diisi Cash, ubah bila perlu.');
            else if (acc.generic && acc.label && !/^(saldo|rekening)$/.test(acc.label)) d.warn.push(`"${acc.label.toUpperCase()}" tidak ada sebagai dompet — dicatat ke Saldo umum.`);
        }
        d.note = tokens.filter((t, k) => !used[k] && !STOP.has(t) && !SRC_PREP.test(t) && !DST_PREP.test(t) && !/^(?:transfer|tf|trf|top|up|topup|pindah\w*)$/.test(t)).join(' ').replace(/\s+/g, ' ').trim();
        d.note = d.note ? d.note.charAt(0).toUpperCase() + d.note.slice(1) : '';
        drafts.push(d);
    }
    return drafts;
}
