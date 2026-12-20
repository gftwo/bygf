/* ==========================================================================
   LOGO BYgf — SATU LOGO UNTUK TIAP TEMA
   Tiap tema punya logo sendiri (berkas img/logos/<tema>.webp, ubin bersudut bulat dengan latarnya sendiri).
   Dipasang lewat penanda <span data-bylogo="ukuran"></span> di HTML atau string template mana pun, dan menggantikan
   isi semua <svg class="bg-logo"> yang sudah ada di index.html. Saat tema diganti, semua logo ikut berganti
   (MutationObserver pada atribut data-theme-preset), begitu juga favicon dan pratinjau di pemilih tema.
   Glyph garis "by" lama dipertahankan sebagai cadangan bila gambar gagal dimuat.
   ========================================================================== */
(function () {
    'use strict';
    const THEMES = ['editorial', 'neon', 'minimal', 'playful', 'laut', 'senja', 'bybi', 'malam', 'sakura', 'kopi'];
    const GLYPH = '<path d="M5 2.5V32"/><circle cx="15" cy="22" r="10"/><path d="M31 12L40.8 31"/><path d="M49 12L38.5 36.5Q37 40 33 41.5"/>';
    const NS = 'http://www.w3.org/2000/svg';

    const preset = () => { const t = document.documentElement.getAttribute('data-theme-preset'); return THEMES.includes(t) ? t : 'editorial'; };
    const src = (t = preset()) => `img/logos/${t}.webp`;
    const cache = {};
    const img = t => { if (!cache[t]) { const i = new Image(); i.src = src(t); cache[t] = i; } return cache[t]; };

    const svg = px => `<svg class="bg-logo bg-logo-has-img" style="width:${px}px;height:${px}px" viewBox="0 0 48 48" role="img" aria-label="BYgf"><rect class="bg-logo-bg" width="48" height="48" rx="13"/><g class="bg-logo-glyph" transform="translate(24 24) scale(.58) translate(-27 -23)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="6">${GLYPH}</g><image class="bg-logo-img" href="${src()}" width="48" height="48" preserveAspectRatio="xMidYMid meet"/></svg>`;

    // Logo statis di index.html (inline svg) ikut memakai gambar tema.
    function upgrade(root) {
        if (!root || root.nodeType !== 1) return;
        const list = root.matches && root.matches('svg.bg-logo') ? [root] : [];
        root.querySelectorAll('svg.bg-logo').forEach(n => list.push(n));
        list.forEach(n => {
            if (n.querySelector('.bg-logo-img')) return;
            const im = document.createElementNS(NS, 'image');
            im.setAttribute('class', 'bg-logo-img'); im.setAttribute('href', src()); im.setAttribute('width', '48'); im.setAttribute('height', '48'); im.setAttribute('preserveAspectRatio', 'xMidYMid meet');
            n.appendChild(im); n.classList.add('bg-logo-has-img');
        });
    }

    function fill(root) {
        if (!root || root.nodeType !== 1) return;
        const list = root.matches && root.matches('[data-bylogo]') ? [root] : [];
        root.querySelectorAll('[data-bylogo]').forEach(n => list.push(n));
        list.forEach(n => { const px = Math.min(96, Math.max(12, parseInt(n.dataset.bylogo, 10) || 24)); n.removeAttribute('data-bylogo'); n.classList.add('bylogo'); n.innerHTML = svg(px); });
        upgrade(root);
    }

    // Gambar logo tema ke canvas (untuk gambar Wrapped yang dibagikan). Memakai gambar tema bila sudah termuat; jika belum, glyph lama.
    function draw(ctx, x, y, size, bg, fg) {
        const im = img(preset());
        if (im.complete && im.naturalWidth > 0) { try { ctx.drawImage(im, x, y, size, size); return; } catch (e) { /* jatuh ke glyph */ } }
        const k = size / 48; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.fillStyle = bg; ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(0, 0, 48, 48, 13) : ctx.rect(0, 0, 48, 48)); ctx.fill();
        ctx.translate(24, 24); ctx.scale(.58, .58); ctx.translate(-27, -23);
        ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ['M5 2.5V32', 'M31 12L40.8 31', 'M49 12L38.5 36.5Q37 40 33 41.5'].forEach(d => ctx.stroke(new Path2D(d)));
        ctx.beginPath(); ctx.arc(15, 22, 10, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    // Pratinjau logo di tiap kartu pemilih tema (Setelan › Tema & Tata Letak).
    function decoratePresets() {
        THEMES.forEach(t => {
            const card = document.getElementById('preset-' + t), pv = card && card.querySelector('.preset-preview');
            if (!pv || pv.querySelector('.preset-logo')) return;
            const i = document.createElement('img'); i.className = 'preset-logo'; i.alt = ''; i.width = 28; i.height = 28; i.decoding = 'async'; i.src = src(t);
            pv.appendChild(i);
        });
    }

    function apply() {
        const t = preset(), s = src(t);
        document.querySelectorAll('.bg-logo-img').forEach(n => { if (n.getAttribute('href') !== s) n.setAttribute('href', s); });
        const fav = document.querySelector('link[rel="icon"]');
        if (fav) { fav.setAttribute('type', 'image/png'); fav.setAttribute('href', `img/logos/${t}-64.png`); }
        img(t);
    }

    window.BYLogo = { svg, fill, draw, src, themes: THEMES, apply };
    const start = () => {
        fill(document.body); decoratePresets(); apply();
        new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(fill))).observe(document.body, { childList: true, subtree: true });
        new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme-preset'] });
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
