/* ==========================================================================
   LOGO BYgf DI BANYAK TEMPAT — satu sumber gambar logo (glyph yang sama dengan header & menu),
   dipasang lewat penanda <span data-bylogo="ukuran"></span> di HTML atau string template mana pun.
   Warna mengikuti tema lewat kelas .bg-logo (lihat css/bygf-shell.css), jadi benar di semua tema.
   ========================================================================== */
(function () {
    'use strict';
    const GLYPH = '<path d="M5 2.5V32"/><circle cx="15" cy="22" r="10"/><path d="M31 12L40.8 31"/><path d="M49 12L38.5 36.5Q37 40 33 41.5"/>';
    const svg = px => `<svg class="bg-logo" style="width:${px}px;height:${px}px" viewBox="0 0 48 48" role="img" aria-label="BYgf"><rect class="bg-logo-bg" width="48" height="48" rx="13"/><g class="bg-logo-glyph" transform="translate(24 24) scale(.58) translate(-27 -23)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="6">${GLYPH}</g></svg>`;

    function fill(root) {
        if (!root || root.nodeType !== 1) return;
        const list = root.matches && root.matches('[data-bylogo]') ? [root] : [];
        root.querySelectorAll('[data-bylogo]').forEach(n => list.push(n));
        list.forEach(n => { const px = Math.min(96, Math.max(12, parseInt(n.dataset.bylogo, 10) || 24)); n.removeAttribute('data-bylogo'); n.classList.add('bylogo'); n.innerHTML = svg(px); });
    }

    // Menggambar logo ke canvas (untuk gambar Wrapped yang dibagikan). Path sama dengan GLYPH di atas.
    function draw(ctx, x, y, size, bg, fg) {
        const k = size / 48; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.fillStyle = bg; ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(0, 0, 48, 48, 13) : ctx.rect(0, 0, 48, 48)); ctx.fill();
        ctx.translate(24, 24); ctx.scale(.58, .58); ctx.translate(-27, -23);
        ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ['M5 2.5V32', 'M31 12L40.8 31', 'M49 12L38.5 36.5Q37 40 33 41.5'].forEach(d => ctx.stroke(new Path2D(d)));
        ctx.beginPath(); ctx.arc(15, 22, 10, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    window.BYLogo = { svg, fill, draw };
    const start = () => { fill(document.body); new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(fill))).observe(document.body, { childList: true, subtree: true }); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
