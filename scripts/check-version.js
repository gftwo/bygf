#!/usr/bin/env node
/* Pastikan SEMUA tempat yang menulis nomor versi sama dengan package.json (sumber kebenaran).
   Dijalankan di CI sebelum membangun APK (lihat .github/workflows/android.yml) dan bisa dipakai lokal: `npm run check:version`.
   versionName APK diambil dari package.json, jadi bila semua tempat ini cocok, APK pasti bernomor sama dengan aplikasinya. */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ver = JSON.parse(read('package.json')).version;
const checks = [
    ['sw.js (VERSION)', () => (read('sw.js').match(/const VERSION = 'bygf-v([^']+)'/) || [])[1]],
    ['index.html (footer appVersionFooter)', () => (read('index.html').match(/id="appVersionFooter"[^>]*>BYgf v([^<]+)</) || [])[1]],
    ['index.html (modules.css?v=)', () => (read('index.html').match(/css\/modules\.css\?v=([0-9.]+)/) || [])[1]],
    ['js/app/config.js (Changelog terbaru)', () => (read('js/app/config.js').match(/Changelog[\s\S]*?version: 'v([^']+)'/) || [])[1]],
    ['README.md (Versi saat ini)', () => (read('README.md').match(/\*\*Versi saat ini: v([^*]+)\*\*/) || [])[1]]
];
let bad = 0;
checks.forEach(([name, fn]) => { let got; try { got = fn(); } catch (e) { got = undefined; } const ok = got === ver; if (!ok) bad++; console.log(`${ok ? 'OK ' : 'XX '} ${name}: ${got === undefined ? '(tidak ditemukan)' : 'v' + got}${ok ? '' : `  ← seharusnya v${ver}`}`); });
if (bad) { console.error(`\nGAGAL: ${bad} tempat tidak cocok dengan package.json (v${ver}). Samakan dulu sebelum membangun APK.`); process.exit(1); }
console.log(`\nSemua versi seragam: v${ver}`);
