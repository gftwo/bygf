// Aksesibilitas lintas-layar: tombol Escape menutup dialog teratas, dan tombol
// yang hanya berisi simbol (✕ ◀ ▶ ‹ ›) otomatis diberi nama yang terbaca screen reader.
import { App } from './core.js';

const SYMBOL_LABELS = {
    '✕': 'Tutup', '×': 'Tutup', '✖': 'Tutup',
    '◀': 'Sebelumnya', '‹': 'Sebelumnya', '←': 'Sebelumnya',
    '▶': 'Berikutnya', '›': 'Berikutnya', '→': 'Berikutnya',
    '+': 'Tambah', '−': 'Kurangi', '⋯': 'Opsi lainnya', '⋮': 'Opsi lainnya'
};

function nameIconButton(btn) {
    if (btn.hasAttribute('aria-label') || btn.hasAttribute('aria-labelledby')) return;
    const text = (btn.textContent || '').trim();
    const label = btn.getAttribute('title') || SYMBOL_LABELS[text];
    if (label && (text.length <= 2 || btn.getAttribute('title'))) btn.setAttribute('aria-label', label);
}

function nameAll(root) {
    if (root.nodeType !== 1) return;
    if (root.tagName === 'BUTTON') nameIconButton(root);
    root.querySelectorAll('button').forEach(nameIconButton);
}

function topOpenDialog() {
    const open = document.querySelectorAll('.modal-overlay.show');
    return open.length ? open[open.length - 1] : null;
}

document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const dlg = topOpenDialog();
    if (!dlg) return;
    if (!dlg.id || !App.UI) return;
    e.preventDefault();
    // Dialog konfirmasi menunggu jawaban: Escape dihitung "batal" supaya proses yang menunggu tidak menggantung.
    if (dlg.id === 'confirmModal' && typeof App.UI.resolveConfirm === 'function') App.UI.resolveConfirm(false);
    else App.UI.closeModal(dlg.id);
});

const start = () => {
    nameAll(document.body);
    new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(nameAll)))
        .observe(document.body, { childList: true, subtree: true });
};
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
