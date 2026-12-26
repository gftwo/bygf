# BYgf — Catatan Pribadi & Keseharian

Website pribadi untuk mencatat keuangan, kuliah, tugas, makanan, jurnal, dan keseharian.
Dihosting di **GitHub Pages** (juga bisa Netlify), data tersimpan di **Firebase Realtime Database** per akun,
dan tersedia sebagai **aplikasi Android (APK)** yang dibangun otomatis lewat GitHub Actions.

**Versi saat ini: v13.9.0**

---

## Daftar Isi
- [Ringkasan Fitur](#ringkasan-fitur)
- [Struktur Proyek](#struktur-proyek)
- [Aplikasi Android (APK)](#aplikasi-android-apk)
- [Roadmap v14–v16](#roadmap-v14v16)
- [Riwayat Perubahan](#riwayat-perubahan)
  - [v13.9.0](#v1390) · [v13.8.0](#v1380) · [v13.7.0](#v1370) · [v13.6.0](#v1360) · [v13.5.0](#v1350) · [v13.4.0](#v1340) · [v13.3.0](#v1330) · [v13.2.1](#v1321) · [v13.2.0](#v1320) · [v13.1.0](#v1310) · [v13.0.0](#v1300) · [v12.10.0](#v12100) · [v12.9.0](#v1290) · [v12.8.1](#v1281) · [v12.8.0](#v1280) · [v12.7.0](#v1270) · [v12.6.0](#v1260) · [v12.5.0](#v1250) · [v12.4.0](#v1240) · [v12.3.0](#v1230) · [v12.2.0](#v1220) · [v12.1.0](#v1210) · [v12.0.0](#v1200) · [v11.4.2](#v1142) · [v11.4.1](#v1141) · [v11.4.0](#v1140) · [v11.2.0](#v1120) · [v11.1.0](#v1110) · [v11.0.0](#v1100) · [v9.13.0](#v9130) · [v9.12.0](#v9120) · [v9.11.0](#v9110) · [v9.10.3](#v9103) · [v9.10.2](#v9102) · [v9.10.1](#v9101) · [v9.10](#v910) · [v9.9.1](#v991) · [v9.9](#v99) · [v9.8](#v98) · [v9.7](#v97) · [v9.6](#v96) · [v9.5](#v95) · [v9.4](#v94) · [v9.3](#v93) · [v9.2](#v92) · [v9.1](#v91) · [v9.0](#v90)
- [Catatan Keamanan](#catatan-keamanan)
- [Catatan Pengembangan](#catatan-pengembangan)

---

## Ringkasan Fitur

| Area | Isi |
|---|---|
| 🏠 Beranda | Layar "Hari Ini": jadwal kuliah, tugas, makanan hari ini, saldo, jurnal, maskot Bybi, lencana |
| 💰 Keuangan | Catat transaksi (Cash / Saldo + 5 e-wallet), riwayat, Quick Respons, tagihan & cicilan, utang-piutang, alokasi budget 50/20/30, transaksi otomatis |
| 🎓 Kuliah | Sub-tab Kuliah (jadwal, absensi, tugas) dan Catatan (ringkasan, catat, rangkuman, arsip) |
| ✅ Tugas | Kartu "Hari ini", proyek, tag, subtugas, pengulangan, kalender |
| 🍽️ Makan | Catatan makan hari ini (rating per makan, nasi sendiri/beli/tanpa), riwayat, wishlist, roda "Makan apa?" |
| 🕌 Sholat | Jadwal sholat sampai tingkat kecamatan (dihitung di perangkat, tanpa internet), checklist harian, sunnah & puasa, qadha, rekap setahun, capaian, mode Ramadan, pengingat HP |
| 👗 Lemari | Isi lemari berfoto, pakaian hari ini, tingkat kotor & jadwal cuci otomatis (ikut jadwal Kuliah), padu padan favorit |
| 📝 Notes | Jurnal harian (rating + refleksi opsional: hal baik, masalah, pelajaran, rencana) + catatan bebas |
| 📊 Laporan | Bulanan/mingguan/custom, grafik, per kategori, export PDF |
| 🔐 Brankas | Khusus akun admin: penyimpan kata sandi terenkripsi |
| ⚙️ Setelan | 6 tema, kategori kustom, pengingat HP, pengaman & cadangan data |

---

## Struktur Proyek

```
index.html            halaman utama
sw.js                 service worker (cache offline)
manifest.json         manifest PWA
css/                  gaya (tema, shell, modul, beranda)
js/app/               inti aplikasi (state, db, ui, handlers, auth, notify, guard, …)
js/modules/           modul fitur (daily, vault, fun, home, goals, …)
native/               jembatan plugin Capacitor (notifikasi lokal)
.github/workflows/    build APK otomatis (android.yml)
PANDUAN_APK.md        panduan membangun APK
```

---

## Aplikasi Android (APK)

APK dibangun oleh GitHub Actions dari kode yang sama (Capacitor 6, Java 17, build debug).
Langkah lengkap ada di [`PANDUAN_APK.md`](PANDUAN_APK.md). Setelah mengganti file, jalankan ulang
workflow agar APK memuat versi terbaru. Notifikasi sistem hanya berjalan di APK.

---

## Riwayat Perubahan

### v13.9.0

*Januari 2027*

Setting › 🙈 Tampilan Tab: tab utama (Keuangan, Kuliah, Tugas, Makan, Lemari, Sholat, Notes, Laporan) dan sub-tab-nya bisa disembunyikan sementara lalu dinyalakan lagi. Disimpan di `settings.hiddenTabs` (array id grup/sub-tab), jadi ikut akun dan sinkron semua perangkat. Beranda, Setting, dan Brankas tidak bisa disembunyikan; tiap grup wajib menyisakan satu sub-tab. Implementasi: `App.UI.isTabHidden/hiddenList/setTabVisible/applyHiddenTabs/renderTabVisibility`; `NavGroups[g].subs` diubah jadi getter yang sudah disaring (`_allSubs()` = daftar penuh) sehingga navigasi samping, bawah, kaca, dan Bybi otomatis ikut; tombol grup disembunyikan lewat `<style id="tabHideStyle">`. Tab yang disembunyikan juga: hilang dari kartu/tombol cepat Beranda dan pencarian, tidak bisa dibuka lewat `switchMainGroup` (pulang ke Beranda), dan pengingatnya mati (`App.UI.TAB_NOTIFS` → `data.hiddenGroups` di `App.Notify.build`, plus popup tugas dan popup peringatan keuangan awal). Data tidak disentuh sama sekali. Widget Android tidak ikut disembunyikan.

### v13.8.0

*Januari 2027*

Perapian Kelola dan Catatan Kuliah. Sub-tab Kelola jadi 3: Tagihan (Cicilan, Tagihan Rutin, dan Utang — `debtSection` dipindah ke `klPane-tagihan`), Budget, dan Transfer (kini memuat kartu Riwayat Penyesuaian Saldo `#adjustmentSection`; tombol melayang dan panel penyesuaian dihapus). Nilai tersimpan `bygf.kelolaTab = 'utang'` otomatis jatuh ke Tagihan. Tab Alokasi dihapus beserta logikanya (`renderAllocation`, `getAllocationStatus`, peringatan "Alokasi" di popup awal). **Data `budgetAllocation` dan `categoryBucketMap` sengaja tetap dimuat, disimpan, dan masuk ekspor/impor** supaya cadangan dan data cloud lama tetap kompatibel.

Catatan Kuliah punya pemilih semester (Semester 1–N atau Semua semester; default = semester berjalan di tab Kuliah, pilihan terakhir diingat di `bygf.lectureSem`). Daftar matkul, catatan, rangkuman, arsip, dan ekspor hanya menampilkan matkul semester terpilih; `KuliahPro.getCourses(includeFuture)` kini mengembalikan `sem` dan `getCurrentSem/getSemCount` ditambahkan. Data catatan tidak berubah; catatan yatim tetap terlihat di "Semua semester".

### v13.7.0

*Januari 2027*

Kelola (`view-planning`) dipecah jadi 4 sub-tab bergaya Kuliah (`.kp-itab`): Tagihan (Tagihan & Cicilan + Tagihan Rutin), Utang, Budget, Transfer. Kontrol: `App.UI.kelolaTab(id)`; tab terakhir diingat di `localStorage` (`bygf.kelolaTab`) dan dipulihkan di `switchTab('planning')`. Lencana merah di tab Tagihan = cicilan jatuh tempo ≤ 3 hari + `AppModules.api('bills').urgent()`. `bills.js` kini menyisipkan `billsSection` tepat sesudah `paylaterSection` di mana pun parent-nya. Tidak ada perubahan struktur data.

Budget "Semua Kategori": opsi `__all__` di form (`bCategory`) membatasi total semua pengeluaran (mingguan atau bulanan, transaksi `excludeFromBudget` tidak dihitung). Datanya tetap `{id, category:'__all__', amount, period}` (renderer dan peringatan Beranda memang sudah mengenalnya). Kartu `.bd-hero` selalu di atas dengan sisa/lewat dan saran aman per hari (`budgetDaysLeft`). Perhitungan periode dan terpakai dipusatkan di `App.Handlers.budgetRange/budgetSpent`. `checkBudgetCrossing()` (dipanggil dari `renderAll`) menampilkan toast saat budget mana pun naik ke ≥ 80% atau ≥ 100%, untuk semua jalur pencatatan; tidak memblokir transaksi. `health.js` tidak lagi menandai `__all__` sebagai kategori yatim.

### v13.6.0

*Januari 2027*

Lima widget Android bergambar (hanya APK; kode di `native/android/`). `GlassesWidget`, `CassetteWidget`, `CloudWidget` ("Being together": tanggal hari ini + angka hari ke-N tahun ini, tata letak sama di `CounterWidget`), `PreciousWidget` (tanggal, hari ke-N, 1 dari 7 kalimat motivasi `PreciousWidget.QUOTES`, indeks = nomor hari lokal mod 7), dan `ClockWidget` (jam dan tanggal pakai `TextClock`, kalender bulan ini dan ikon baterai digambar di `build()`). Widget bergambar digambar sebagai satu bitmap seukuran widget (`ArtWidget`, foto di `res/drawable-nodpi/art_*.jpg`, font di `assets/fonts/`, dipangkas ke huruf Latin dasar), ukuran mengikuti `OPTION_APPWIDGET_*`. `WidgetTick` (alarm tidak tepat waktu: tengah malam atau 15 menit sekali, ditambah siaran DATE_CHANGED / TIME_SET / TIMEZONE_CHANGED) menggambar ulang kelimanya lewat `BygfWidgets.updateTime`. `apply.py` kini juga menyalin `native/android/assets` dan memasang 11 widget + penerima `WidgetTick`. Tidak ada perubahan pada data atau kode web.

### v13.5.0

*Januari 2027*

Widget Android (hanya APK; kode di `native/android/`). Widget baru `TodayWidget` ("Hari ini", 4×5, bisa diubah ukurannya): total saldo + kotak sub saldo + cash, daftar kuliah, daftar tugas. Jumlah baris menyesuaikan tinggi widget (`OPTION_APPWIDGET_MAX_HEIGHT`). Kotak di kuliah = hadir, kotak di tugas = selesai. Ceklis ditulis ke antrean di `SharedPreferences` (`BygfWidgets.toggleItem`), langsung tampil di widget, lalu diterapkan ke data saat aplikasi dibuka: `App.Native.drainWidget()` memanggil `takeWidgetActions`, menerapkan lewat `AppModules.api('daily').setDone`, `KuliahPro.setTaskDone`, dan `KuliahPro.setHadir` (idempoten, tidak menimpa catatan sakit/izin/alpa, ditolak saat libur semester), lalu `ackWidgetActions`. Data widget kini membawa `balance.subs` dan `board` (tugas dan kuliah hari ini). Semua widget memakai latar gradasi per widget (`wbg_*`), lingkaran dekorasi, dan baris `wchip`. Saldo 4×2 menampilkan kotak sub saldo + cash. `apply.py` memasang 6 widget dan aman diulang. Belum diuji di perangkat: build CI dan tampilan di launcher.

### v13.4.0

*Januari 2027*

Kuliah per semester (`js/kuliah-pro.js`). Data baru di `kuliahPro.v1`: `semesters` (8 entri `{n,start,end}`), `catalogV`, dan per matkul `sem`, `kode`, `catalog`. Matkul lama tanpa `sem` otomatis menjadi Semester 1; katalog Semester 1–5 disemai sekali dengan id tetap `cat-<kode>` (matkul lama bernama sama hanya diberi kode). Semester yang berlaku ditentukan dari tanggal: di luar rentang = libur, `getOccurrencesForDate()` kosong sehingga absen, pengingat kelas, Beranda, dan Lemari ikut berhenti. Selama tanggal semester belum diisi, perilaku lama dipertahankan (tanpa libur). Pengingat baru `semfill` (H-7/H-5/H-3/H-1, grup Kuliah) lewat `KuliahPro.semesterPrompts()`. UI: judul besar "SEMESTER N" + tombol gerigi ⚙️ (modal `kpSettingsModal`) menggantikan tautan "Atur awal semester". Label bulan v13.1.0–v13.3.0 dikoreksi menjadi Januari 2027.

### v13.3.0

*Januari 2027*

Modul baru `js/modules/bills.js` (Kelola › 🧾 Tagihan Rutin): tagihan bulanan bernominal berubah-ubah, pembayaran = transaksi pengeluaran (`_source: 'bill'`), bukti screenshot, perbandingan bulan lalu. Notifikasi grup `routine` di `js/app/notify.js`.

### v13.2.1

*Januari 2027*

Kotak centang pengingat setoran dipindah ke Setelan > Notifikasi (tombol per tabungan, `api('savings').reminders/setRemind`).

### v13.2.0

*Januari 2027*

Login/Daftar didesain ulang (blok `LOGIN / DAFTAR` di `css/modules.css`, markup di `index.html`). Teks bantu dihapus: subjudul login, keterangan pengingat setoran, label matkul Lemari.

### v13.1.0

*Januari 2027*

Tabungan dirombak total (`js/modules/savings.js`, blok `tbx-*` di `css/modules.css`): foto per tujuan, jadwal harian/mingguan/bulanan, kalender setoran dicoret saat periode penuh, grafik, carousel, dan setoran yang mengurangi saldo asli. Pengingat setoran di `js/app/notify.js`. Logo per tema di `img/logos/` (`js/modules/brand.js`). Updater APK menampilkan versionName terpasang; `scripts/check-version.js` dijalankan di CI.

### v13.0.0
UTS/UAS minggu 8 dan 16 + pindah jadwal kuliah (`js/kuliah-pro.js`), banner Beranda bulanan (`js/modules/banner.js`), tema Sakura dan Kopi (`css/bygf-themes.css`), logo di banyak tempat (`js/modules/brand.js`), bahasa Indonesia/English (`js/i18n.js`, kamus `js/i18n/en-*.js`). Data lama tetap kompatibel: Kuliah menambah `exams` dan `semesterStart`, pindah jadwal memakai kunci `movedTo` pada `overrides`.

### v12.10.0
Perbaikan UI bertahap (aksesibilitas), tanpa mengubah tata letak: kontras `--text-light` di 8 tema (WCAG AA 4.5:1), cincin fokus keyboard, Esc menutup dialog, nama tombol simbol untuk pembaca layar, area sentuh 44px, zoom layar diizinkan, `prefers-reduced-motion` global. Berkas baru: `js/app/a11y.js`.

### v12.9.0

*Desember 2026*

- Kartu dompet bawaan: 8 gambar kartu (GoPay, DANA, SeaBank, ShopeePay, myBCA, Bank INA, Krom Bank, OVO) sudah disertakan di aplikasi dan langsung dipakai otomatis oleh dompet bawaan serta dompet kustom bernama BCA, Bank INA, atau OVO. Tidak butuh internet.
- Di Ubah kartu ada pilihan kartu bawaan (ketuk untuk memilih), opsi "Tanpa gambar", atau tetap bisa memakai link gambar sendiri. Tombol "Bawaan" mengembalikan kartu seperti semula.
- Kartu pendek (rasio sampai 3,3:1) kini ditampilkan utuh tanpa terpotong.

### v12.8.1

*Desember 2026*

- Kartu dompet kini menyesuaikan gambar: tinggi kartu mengikuti rasio gambar (tidak lagi terpotong), dengan batas wajar agar tumpukan tetap rapi. Bagian kartu yang terlihat di tumpukan tetap sama untuk semua kartu.

### v12.8.0

*Desember 2026*

- Kartu dompet bertumpuk ala dompet digital: Rincian Saldo kini berupa tumpukan kartu (Cash + semua dompet) dengan lencana saldo di tiap kartu. Ketuk kartu untuk membukanya (saldo besar + tombol Ubah kartu), ketuk lagi untuk menutup.
- Gambar kartu dari link: tiap dompet (termasuk Cash dan dompet bawaan) bisa diberi gambar kartu dengan menempel link gambar dari Google. Link hasil Google Images dan link Google Drive dirapikan otomatis; tanpa gambar, kartu berwarna otomatis dengan logo dan nama.
- Logo dompet kini bisa juga dari link gambar (selain upload). Bila gambar tidak bisa dimuat, tampilan otomatis kembali ke emoji/warna.

### v12.7.0

*Desember 2026*

- Logo dompet dari gambar: di Pengaturan › 👛 Dompet, tiap dompet bisa diberi logo dengan memilih gambar dari galeri. Gambar otomatis dipotong persegi dan dikecilkan (96 px) agar ringan dan ikut tersinkron.
- Dompet bawaan (SeaBank, KromBank, GoPay, DANA, ShopeePay) kini juga bisa diganti logo/emojinya, dan bisa dikembalikan ke bawaan lewat tombol "Bawaan". Namanya tetap, agar data lama tidak terganggu.
- Logo tampil di Rincian Saldo, Riwayat Transfer, dan lencana akun pada Riwayat Transaksi (kini menyebut nama dompet). Daftar pilihan (dropdown) tetap memakai emoji karena browser tidak bisa menampilkan gambar di sana.

### v12.6.0

*Desember 2026*

- Tabungan: setor kini benar-benar memotong saldo akun (Cash/dompet) dan tarik menambahkannya. Akun wajib dipilih, ada pratinjau saldo sebelum → sesudah, dan notifikasi menyebut saldo yang berubah.
- Catatan tabungan lama yang belum terhubung ke akun punya tombol 🔗 untuk menghubungkannya, supaya saldonya ikut berubah.
- Perbaikan: setor/tarik dari dompet kustom kini tersimpan benar, dan Sinkron Saldo ikut menghitung setoran tabungan.
- Brankas: form lengkap — Nama app/situs, Akun, Username/email, Nomor, Sandi, PIN, dan Catatan khusus bebas (beberapa baris). Semua bisa disalin; Sandi dan PIN disembunyikan sampai ditampilkan. Pencarian mencakup akun dan nomor. Data lama tetap aman.

### v12.5.0

*Desember 2026*

- Dompet kustom: tambah dompet sendiri (mis. BCA, Jago, OVO) di Pengaturan › 👛 Dompet, lengkap dengan ikon. Bisa diubah namanya kapan saja.
- Dompet baru otomatis muncul di semua tempat: Catat Transaksi, Transfer, Edit, Template Cepat, Filter Riwayat, Rincian Saldo, Sinkron Saldo, Tabungan, dan Catat Makanan.
- Catat dengan Suara mengenali nama dompet kustom (mis. "transfer dari BCA ke DANA 500 ribu").
- Aman untuk data lama: dompet bawaan tidak berubah dan dompet yang sudah dipakai transaksi tidak bisa dihapus (hanya diganti nama) agar saldo tidak bergeser.

### v12.4.0

*Desember 2026*

- Catat dengan Suara (baru): tombol 🎤 Suara di Catat Transaksi. Ucapkan atau ketik, mis. "hari ini beli kopi 25 ribu pakai dana, transfer dari seabank ke gopay 500 ribu" — langsung jadi beberapa draf transaksi/transfer.
- Pengurai bahasa Indonesia: paham angka (25 ribu, 25rb, 2,5 juta, dua puluh lima ribu), tanggal (hari ini, kemarin, 3 hari lalu, tanggal 5), akun (Cash, SeaBank, KromBank, GoPay, DANA, ShopeePay), masuk/keluar/transfer/top up/tarik tunai, dan kategori otomatis.
- Selalu ada pratinjau: nominal, tanggal, akun, kategori, keterangan bisa diedit dan draf bisa dibuang; tidak ada yang tersimpan sebelum menekan Simpan. Nama bank yang tidak ada di aplikasi diberi peringatan.
- Bila mikrofon browser tidak tersedia (mis. di APK), dikte lewat ikon 🎤 di keyboard HP lalu tekan Proses.

### v12.3.0

*Desember 2026*

- Tab Lemari ditata ulang: 7 sub-tab dirapikan jadi 4 (Lemari, Outfit, Harian, Bawaan) dengan sakelar kecil di dalamnya (Koleksi | Cuci, Padu Padan | Plan, Hari Ini | Riwayat). Semua fitur lama tetap ada.
- Koleksi lebih ringkas: 3 kolom foto, pencarian + urutan sejajar, kategori bisa digeser; Cuci menampilkan jumlah di sakelar dan "Masih aman" bisa dilipat.
- Hari Ini: tombol Simpan catatan/Hapus kini di atas daftar pilihan dan grid lebih padat.
- Riwayat gaya Riwayat Keuangan: dikelompokkan per tanggal beserta pakaian yang dipakai hari itu, navigasi bulan, cari pakaian, ketuk hari untuk mengubah. Statistik lama tetap ada di tombol "Statistik".

### v12.2.0

*Desember 2026*

- **Lemari › Bawaan:** daftar bawaan dari templat (tas kuliah, bawaan harian, perjalanan sehari, menginap/liburan, olahraga, ibadah) atau kosong. Centang saat barang masuk tas, *Reset centang* untuk dipakai ulang, *Dari Plan Outfit* menambahkan pakaian yang direncanakan di tanggal daftar. Daftar bisa diberi tanggal.
- **Tugas › Hari Penting:** hitung mundur sekali atau tiap tahun (tanggal asli disimpan, jadi "ke-N" terhitung; 29 Februari dirayakan 28 Februari di tahun biasa). Tiga hari terdekat (30 hari ke depan) tampil di Beranda.
- **Tabungan:** *Target tanggal* opsional. Kartu menampilkan kekurangan, perlu menabung berapa per minggu/bulan, dan proyeksi tercapai kapan dari laju bersih 30 hari terakhir (saldo awal tidak dihitung sebagai laju). Data lama tetap kompatibel.
- **Notifikasi:** *Hitung mundur hari penting* (H-n pada jam pilihan + hari-H; n 0–30) dan *Bawaan belum lengkap* (malam sebelum tanggal daftar + pagi hari-H; hilang saat semua dicentang). Keduanya Mati/Biasa/Stay.
- Dua modul data baru (`events`, `packing`); data lama tidak berubah.

### v12.1.0

- **Wrapped:** pilih periode sendiri (bulan apa saja, Tahunan, atau Semua waktu) lalu tekan **Putar Wrapped**. Kilas balik tampil sebagai popup beranimasi: kartu bergeser, angka berhitung naik, otomatis maju (bisa dijeda; tahan layar untuk menahan), geser/ketuk untuk pindah, dan tiap kartu bisa disimpan sebagai gambar.
- **Plan Outfit:** kini kalender bulanan. Tanggal dengan rencana menampilkan paduan pakaiannya; ketuk tanggal untuk detail, tambah, ubah, atau lewati.
- **Beranda:** kartu "Outfit hari ini" bila ada plan hari ini (tombol *Pakai sekarang* mencatat ke Pakaian Hari Ini).
- **Notifikasi:** pengingat baru "Outfit dari Plan hari ini" (Mati/Biasa/Stay, jam bisa diatur, bawaan 07:00). Bila aktif, pengingat umum "Isi outfit hari ini" dilewati di hari yang sudah punya plan agar tidak ganda.
- Data lama tetap kompatibel; tidak ada perubahan struktur data.

### v12.0.0
*November 2026 — Wrapped dan Plan Outfit*
- **Wrapped** (`js/modules/wrapped.js`, Laporan › Wrapped): kilas balik **bulanan** atau **tahunan** dalam kartu geser ala story (ketuk sisi kiri/kanan, geser, atau tombol). Slide: pembuka (jumlah catatan), Keuangan (pengeluaran, naik/turun dari periode sebelumnya, 3 kategori teratas, pengeluaran terbesar, hari tanpa jajan), Tugas, Kuliah, Makan, Lemari, Sholat, Jurnal, Tabungan, dan ringkasan. Fitur tanpa data di periode itu dilewati. Tiap kartu bisa **disimpan sebagai PNG** (1080×1350). Hanya membaca data, dihitung di perangkat, tidak menyimpan apa pun; Brankas tidak pernah dibaca. `KuliahPro.getAttendance()` ditambahkan untuk membaca absensi.
- **Plan Outfit** (Lemari › Plan Outfit, `lm-plan`): rencana pakaian per hari, **sekali** di tanggal tertentu atau **mingguan** (pilih hari, mulai berlaku). Pakaian dipilih manual atau diisi dari outfit tersimpan (Padu Padan). Tampilan 7 hari ke depan, **Pakai sekarang** (menambah ke Pakaian Hari Ini tanpa menimpa), **Lewati hari ini** untuk rencana mingguan, ubah/hapus. Data: `wardrobe.plans`.
- Pengingat outfit (notifikasi) menampilkan isi rencana hari itu bila ada.

### v11.4.2
*November 2026 — penempatan Setelan Notifikasi*
- Kotak **Notifikasi** di Setelan kini kotak lipat (tertutup bawaan, status buka/tutup diingat saat dirender ulang) dan berada di bawah *Pengaman & Cadangan Data*.

### v11.4.1
*November 2026 — Tabungan memindahkan saldo*
- **Setor/Tarik memindahkan uang:** setor memotong akun asal (Cash atau dompet seperti SeaBank/GoPay), tarik menambah akun tujuan. Pilihan **"Tanpa mengubah saldo"** tersedia untuk uang yang memang sudah terpisah. Akun terakhir dipakai diingat. Peringatan (bukan blokir) bila saldo akun kurang, sama seperti form lain.
- Dicatat di entri tabungan (`acc`), dibaca `App.UI.getBalances()` lewat `savings.moves()`; menghapus catatan/tabungan otomatis mengembalikan saldo akun. Perpindahan ini tidak muncul di Riwayat Keuangan (hanya di riwayat Tabungan) dan tidak masuk Laporan/Alokasi. Saldo tabungannya sendiri tetap tidak masuk total saldo.

### v11.4.0
*November 2026 — sub-tab Tabungan (nomor v11.3 dilewati atas permintaan pemilik)*
- **Keuangan › Tabungan** (`js/modules/savings.js`, modul `savings`): beberapa tabungan dengan nama, ikon, target opsional (bilah progres), saldo awal, **Setor**, **Tarik** (tidak boleh melebihi saldo), dan riwayat yang bisa dihapus per catatan. Saldo dihitung dari jumlah catatan sehingga tidak bisa selisih.
- **Saldo tabungan berdiri sendiri:** tidak mengubah Cash/Saldo, total saldo, Alokasi, Laporan, widget, maupun badge. Data tersimpan di akun dan ikut backup. Modul arsip `goals` (Target lama) tidak disentuh.

### v11.2.0
*November 2026 — notifikasi 3 mode + pengingat Lemari + perbaikan build widget*
- **Mode notifikasi per jenis:** Mati · Biasa (bisa digeser) · Stay (`ongoing`, tidak bisa digeser). Saklar lama dimigrasi otomatis (hidup → Biasa, mati → Mati). Popup di dalam aplikasi (tugas hari ini, jurnal & backup) hanya Mati/Muncul.
- **Stay hilang otomatis:** tiap data tersimpan, notifikasi yang sudah tampil dicocokkan ulang dengan data; yang urusannya selesai dihapus (tugas dicentang, deadline kuliah selesai, absen dicatat, outfit dicatat, transaksi hari itu ada, tagihan lunas, transaksi otomatis dijalankan, sholat dicentang). Satu urusan hanya menyisakan notifikasi terbarunya. Laporan mingguan: hilang saat diketuk. Notifikasi yang belum selesai dipertahankan sampai 7 hari. Android 14+ dapat mengizinkan pengguna menggesernya pada kondisi tertentu.
- **Setelan Notifikasi** menjadi kartu sendiri, dikelompokkan: Keuangan, Tugas & Kuliah, Lemari, Sholat, Di dalam aplikasi.
- **Lemari:** pengingat "Isi outfit hari ini" (default 18.00); dilewati/dihapus bila Pakaian Hari Ini sudah dicatat; ketuk membuka Lemari › Hari Ini.
- **Perbaikan build APK:** `android.yml` belum memanggil `native/android/apply.py`, sehingga widget, plugin `BygfNative`, dan sidik jari tidak ikut terpasang. Langkah itu kini ditambahkan.

### v11.1.0
*November 2026 — keamanan, data, dan fitur Android*
- **Brankas:** buka dengan sidik jari (APK; kunci utama dibungkus kunci Android Keystore yang wajib sidik jari, kunci utama tetap jadi cadangan), ekspor/impor Brankas terenkripsi (`.bygfvault`, hanya ciphertext, dibuka dengan kunci utama yang sama; impor menyimpan salinan brankas lama).
- **Widget homescreen (APK):** Tugas, Saldo (tombol sembunyikan), Jadwal Kuliah (hanya yang belum selesai; bila hari ini selesai lanjut ke hari berikutnya), Pakaian (hari ini + yang waktunya dicuci), Catatan cepat. Ketuk widget membuka tab terkait (`bygf://…`). Diperbarui tiap data tersimpan/aplikasi dibuka dan tiap 30 menit oleh sistem.
- **Badge ikon** (tugas jatuh tempo + pakaian waktunya dicuci; bergantung launcher HP), **pengingat bertahan** (jadwal dipasang ulang tiap aplikasi dibuka, plugin notifikasi memulihkan jadwal setelah HP restart, tombol izin latar belakang), **cek pembaruan APK** (GitHub Releases), **cadangan otomatis ke folder HP** (`Documents/BYgf`, 7 berkas).
- **Kesehatan Data** (Setelan › Pengaman & Cadangan Data): transaksi ganda/id kembar/angka tidak wajar/saldo minus/data yatim/ukuran data. Perbaikan selalu didahului snapshot; transaksi ganda dipindah ke Sampah.
- **Pemulihan otomatis:** data cloud yang strukturnya rusak diganti salinan sehat (cadangan lokal → riwayat → snapshot) dan yang rusak diamankan di IndexedDB; sinkron gagal dikirim ulang (5 dtk → 5 mnt).
- **Penyimpanan lokal besar (IndexedDB)** melengkapi localStorage untuk cermin data dan snapshot (batas snapshot naik dari 1,5 MB ke 12 MB). Pemecahan data di Firebase belum dilakukan (lihat catatan rilis); ukuran data dipantau di Kesehatan Data.
- **Lazy load:** Chart.js dan jsPDF/autoTable dimuat saat dibutuhkan (`js/lazy-libs.js`).
- **Firebase Rules:** `firebase/database.rules.json` + `firebase/ATURAN.md` (belum diterapkan; tempel manual).
- Build APK: `native/android/apply.py` memasang widget, plugin `BygfNative`, dan dependensi `androidx.biometric` di CI. Dependensi baru: `@capacitor/app`, `@capacitor/filesystem`, `@capawesome/capacitor-badge`.

### v11.0.0
*November 2026 — dua tema baru dengan navigasi sendiri + Padu Padan di Lemari. Mulai rilis ini nomor depan naik 1 setiap ada tab/tema baru.*
- **Tema Bybi** (terang mint): menu bawah dan sidebar disembunyikan; navigasi lewat maskot robot Bybi yang melayang di kanan bawah. Ketuk = ucapan sesuai tab yang dibuka + animasi; tahan 0,4 dtk = menu melingkar ke semua tab (akun admin hanya melihat Brankas). Bereaksi otomatis pada lencana menu (Tugas, Kuliah, Makan, Lemari), tidur setelah 15 dtk. Mendukung keyboard (Enter/Spasi, M/↑ buka menu, Esc tutup) dan *reduced motion*. File: `js/bybi-nav.js`.
- **Tema Malam** (biru malam, kaca): sidebar kaca dengan submenu akordeon dari sub-tab tiap grup, penanda aktif, tombol ciutkan jadi rel ikon (tersimpan), di HP berupa laci kiri + tombol menu melayang. Latar langit malam, bulan, dan danau. File: `js/glass-nav.js`.
- **Lemari › Padu Padan (baru):** sub-tab untuk mencoba outfit di boneka dengan foto asli. Pilih Atasan, Dalaman, Bawahan, Sepatu, Kalung; kemeja/jaket bertanda kancing atau resleting bisa *Terbuka* sehingga kaos di dalamnya tampak. *Simpan outfit* (tersimpan di akun dan ikut backup) dan *Pakai hari ini* (langsung masuk catatan Pakaian Hari Ini, memengaruhi tingkat kotor). Foto potongan hanya untuk barang yang punya data `pp`; foto yang diganti lewat Ubah menjadi foto biasa dan tidak tampil di Padu Padan.
- **Impor 27 pakaian:** banner "Impor" di Lemari menambahkan 27 pakaian (foto di `icons/lemari/*.webp`, kategori Atasan/Kaos/Bawahan). Sekali jalan, tidak menimpa barang yang sudah ada. Nama barang bisa diubah lewat Ubah.
- Kedua tema hanya lapisan tampilan: navigasi tetap lewat `App.UI.switchMainGroup`, id menu dan lencana tidak berubah; tema lama tidak terdampak. Berkas baru: `css/bygf-nav-themes.css`.

### v9.13.0
*November 2026 — tab Sholat*
- **Sholat (baru):** sub-tab *Hari Ini*, *Sunnah & Puasa*, *Qadha*, *Rekap*, *Capaian*, dan *Ramadan* (muncul otomatis saat bulan Ramadan).
- **Hari Ini:** hitung mundur ke waktu berikutnya, 5 waktu dengan batas akhir dan sisa waktu (Subuh sampai terbit, Isya sampai tengah malam syar'i), status Belum / Sendiri / Jamaah / ✗ terlewat, Imsak, Terbit, Dhuha. Waktu yang belum masuk dikunci; hari lampau bisa diisi.
- **Jadwal dihitung di perangkat** (`js/pray-calc.js`, metode Kemenag, Subuh −20°, Isya −18°, ihtiyati 2 menit), tanpa API dan tanpa internet. Lokasi dipilih sampai **kecamatan** (daftar di `js/data/wilayah.js`, dimuat hanya saat dibuka) atau lewat GPS; zona WIB/WITA/WIT otomatis.
- **Qadha:** ✗ menambah utang sholat; tombol + Qadha dan batalkan, utang awal, qadha puasa dari "tidak puasa (udzur)". **Capaian:** streak 5/5 dan berjamaah, 15 lencana, target mingguan yang bisa diatur, pola waktu & hari yang paling sering terlewat. **Rekap:** kalender bulan, heatmap setahun, capaian per bulan, simpan sebagai gambar PNG.
- **Ramadan:** hitung mundur imsak dan berbuka, puasa, tarawih, tadarus dengan progres khatam, grid hari, jadwal imsakiyah.
- **Pengingat HP (APK):** 30 menit setelah waktu sholat bila belum dicatat (3 hari ke depan, dijadwal ulang otomatis; yang sudah dicentang batal). Di web muncul sebagai banner "Sudah sholat?" dengan Sudah / Sudah berjamaah / Ingatkan 15 menit lagi. Bisa dimatikan di Setelan > Pengingat di HP.
- **Beranda:** kartu *Sholat* (waktu berikutnya, progres hari ini, streak, kalimat Bybi). Lencana merah di menu Sholat menunjukkan sholat yang belum dicatat setelah H+30.
- Modul baru `js/modules/prayer.js` (data `prayer`, ikut Firebase dan backup). Tidak ada suara adzan.

### v9.12.0
*November 2026 — tab Lemari*
- **Lemari (baru):** 4 sub-tab. *Cek Lemari* (kartu barang berfoto, kategori, cari, urutkan, tombol cepat "pakai hari ini", modal detail), *Hari Ini* (pilih pakaian per tanggal, jumlah matkul otomatis dari jadwal Kuliah atau manual, pratinjau pengaruh ke tingkat kotor), *Cuci* (waktunya dicuci, hampir, aman; tandai sudah dicuci satu per satu atau semua), *Riwayat* (padu padan favorit, paling sering dipakai 30 hari, lama tak dipakai, riwayat harian yang bisa diubah).
- **Aturan cuci (skala 30):** kategori dengan batas tetap (Bawahan dan Kaos = 5×) memakai 30 ÷ batas per pakai dan mengabaikan matkul; kategori tanpa batas (Atasan): 0–1 matkul → 3×, 2+ matkul → 2×. Kategori bisa ditambah, diatur ikut-cuci atau tidak, dan diberi batas sendiri.
- Modul baru `js/modules/wardrobe.js` (data `wardrobe` = kategori, barang, catatan harian; ikut Firebase dan backup). `KuliahPro.classCount(tanggal)` ditambahkan untuk membaca jumlah matkul per hari (matkul yang diliburkan tidak dihitung).
- Foto barang dikompres lebih kecil (480 px) karena semua data akun disimpan sebagai satu blob di Firebase. Lencana merah di menu Lemari menunjukkan jumlah pakaian yang waktunya dicuci; pencarian global mencakup nama barang.

### v9.11.0
*November 2026 — penyederhanaan beberapa tab*
- **Keuangan:** sub-tab dan fitur **Target** dihapus dari tampilan. Modul `goals` tetap terdaftar tanpa tampilan agar data target lama tetap tersimpan, tersinkron, dan masuk backup.
- **Kuliah:** hanya 2 sub-tab, *Kuliah* dan *Catatan*. Ringkasan, Catat, Rangkuman, dan Arsip menjadi sub-tab di dalam Catatan (rute lama dari pencarian/notifikasi tetap diarahkan ke sana).
- **Makan:** menjadi *Hari Ini* (form catat, daftar makanan hari ini dengan rating cepat per makan, wishlist) dan *Riwayat*. Baru: penanda **Nasi sendiri / Beli nasi / Tanpa nasi** per makan beserta hitungan bulan ini, dan filter nasi di Riwayat. Jadwal makan lama tetap ada di data (tanpa tampilan); catatan lama dengan "tanpa nasi" otomatis terbaca sebagai *Tanpa nasi*.
- **Notes:** kolom jurnal *Hal baik*, *Masalah*, *Pelajaran*, dan *Rencana besok* baru tampil setelah tombolnya ditekan; kolom yang sudah berisi tetap terbuka. *Catatan bebas* tetap selalu tampil.
- **Setelan:** *Kategori Kustom*, *Pengingat di HP*, dan *Pengaman & Cadangan Data* menjadi kotak lipat seragam dengan garis tepi.
- Teks keterangan yang berlebihan di tab Kuliah dan Tugas dihapus.

### v9.10.3
*November 2026 — penyesuaian tata letak*
- **Dasbor Input:** satu kolom penuh dengan urutan *Rincian Saldo per Dompet* → *Masuk/Keluar bulan ini* → *Quick Respons* → form *Catat Transaksi*.

### v9.10.2
*November 2026 — penyesuaian tata letak*
- **Dasbor Input:** *Rincian Saldo per Dompet* dan *Quick Respons* kini berada **di atas** form Catat Transaksi (berdampingan di layar lebar, bertumpuk di HP). Tampilan yang terpotong di Windows tidak muncul lagi.
- **Setelan:** blok "Cadangan & Sampah" digabung ke dalam **Pengaman & Cadangan Data**, dan judulnya diubah menjadi tombol lipat yang nyaman ditekan.

### v9.10.1
*November 2026 — perbaikan lanjutan v9.10*
- **Quick Respons:** kartu kembali tampil penuh (chip selalu terlihat). Yang disembunyikan hanya form "Tambah / ubah template" di dalam jendela **Kelola**.
- **Brankas:** bisa **menambah & menghapus kategori sendiri** (tombol "+ Kategori"). Kategori kustom tersimpan terenkripsi bersama sandi; menghapus kategori memindahkan sandinya ke *Other*. Maksimal 30, nama ganda ditolak.

### v9.10
*November 2026*
- **Pengingat di HP:** daftar jenis pengingat terlipat; pratinjau jadwal dan teks keterangan panjang dihapus.
- **Brankas:** kategori menjadi **Facebook, Instagram, Gmail, Game, Other**. Logo FB/IG/Gmail diambil dari web (layanan favicon Google), emoji sebagai cadangan saat offline. Kategori lama otomatis menjadi *Other*.
- **Dasbor (Keuangan → Input):** statistik di bawah kartu saldo; form dan panel samping dalam 2 kolom di layar lebar.
- **Tab Tugas:** kartu **"☀️ Hari ini"** di paling atas (tugas hari ini + yang terlambat).
- **Pengaman Data + Import & Export** digabung menjadi satu bagian terlipat: "Pengaman & Cadangan Data".
- **Bayar Tagihan & Utang-Piutang:** pilih **Cash atau e-wallet** (SeaBank, KromBank, GoPay, DANA, ShopeePay) lengkap dengan saldo masing-masing dan peringatan bila saldo kurang; transaksi tercatat ke dompet terpilih.
- **Statistik kehadiran** dihapus (perhitungannya tetap dipakai untuk lencana).

### v9.9.1
*November 2026*
- Layar pembuka animasi logo saat aplikasi dibuka; tampilan mentah (HTML sebelum gaya termuat) tidak terlihat lagi.

### v9.9
*November 2026*
- **Brankas Sandi** menggantikan panel Admin dan hanya untuk akun admin (akun admin kini hanya melihat Brankas). Enkripsi AES-256-GCM, kunci turunan PBKDF2 (250.000 iterasi), kunci utama tidak disimpan di mana pun, kunci otomatis, salin sandi dengan penghapusan clipboard, generator sandi acak.
- **Keamanan:** sandi akun tidak lagi disimpan polos di database; sandi polos peninggalan versi lama dihapus otomatis saat login.
- **Mode offline:** aplikasi tetap terbuka dan formulir tetap bisa diisi tanpa internet; perubahan tersimpan di perangkat dan dikirim otomatis saat online (ada penanda "belum tersinkron").
- **Fitur lucu:** maskot **Bybi** (mood & streak harian), **9 lencana** dengan konfeti, kartu "Hari ini di masa lalu", roda **"Makan apa?"**, dan satu kejutan tersembunyi.

### v9.8
*November 2026*
- **Pengingat di HP (Android):** notifikasi tetap muncul walau aplikasi ditutup — keuangan harian, tagihan & cicilan, transaksi otomatis, tugas, deadline tugas kuliah, 30 menit sebelum kuliah, catat absen, laporan mingguan.
- Setelan → "Pengingat di HP": atur jam dan nyalakan/matikan tiap jenis.
- Proyek **Capacitor + GitHub Actions** untuk membangun APK.
- **Tagihan & Cicilan** punya tanggal jatuh tempo bulanan dengan penanda hari tersisa.
- **Notes:** draf jurnal tidak hilang saat aplikasi ditutup, baris ganda di Riwayat diperbaiki, label rating terbaca di tema gelap.

### v9.7
*November 2026*
- **Beranda "Hari Ini"** sebagai halaman awal: kuliah, tugas, makan, saldo, jurnal.
- **Pencarian global:** tekan `/` atau `Ctrl+K`, atau ikon kaca pembesar.
- **Target Tabungan** (setoran, penarikan, riwayat, kebutuhan per bulan).
- Statistik kehadiran per mata kuliah dengan peringatan batas absen *(dihapus di v9.10)*.
- Tugas kuliah tampil di tab Tugas; catatan makanan bisa dicatat sebagai pengeluaran.
- **Pengaman data:** snapshot otomatis mingguan, pengingat backup file, pengingat jurnal.
- Bisa dibuka offline (service worker).

### v9.6
*November 2026*
- Catatan Kuliah dipindah ke tab Kuliah (Ringkasan, Catat, Rangkuman, Arsip); mata kuliah disamakan dan matkul lama digabung otomatis tanpa kehilangan catatan.
- **Notes jadi jurnal harian** (rating, hal baik, masalah, pelajaran, rencana besok, catatan bebas); catatan lama ada di "Catatan Bebas".
- Notifikasi di luar aplikasi dihapus sementara; pengingat berupa popup di dalam aplikasi.

### v9.5
*November 2026 (termasuk v9.5b)*
- Tab Task diganti nama menjadi **Tugas**; sapaan, tombol Notifikasi, sub-tab Statistik dan Fokus dihapus.
- Teks penjelasan di tab Kuliah, Makan, Setelan dirapikan.
- Dua tema baru: **Laut** (terang, menu di atas) dan **Senja** (gelap hangat, rel ikon).
- Notifikasi browser dan toast deadline dihapus; pengingat berupa popup saat masuk.

### v9.4
*November 2026*
- **Brand kit baru:** ikon aplikasi, logo "by", wordmark "bygf", ikon navigasi SVG yang mengikuti warna tema.

### v9.3
*November 2026*
- Kode Tugas Pro lama dihapus (fiturnya sudah ada di tab Task); data lama di akun tetap aman.
- Ikon aplikasi baru (termasuk maskable untuk Android) dan favicon.
- Tampilan popup dan halaman di keempat tema diperiksa dan dirapikan.

### v9.2
*November 2026*
- **Task & Daily digabung** menjadi satu tab: proyek, tag, subtugas, jam pengingat, pengulangan, kalender, statistik, fokus.
- Data Tugas Pro lama dipindahkan otomatis (sekali) ke akun; semua tersimpan di Firebase per akun.
- **Navigasi bawah di HP:** 4 tab utama + tombol "Lainnya".
- Perbaikan tampilan: gaya dasar global, kartu Laporan, profil di tema gelap.

### v9.1
*Penyesuaian tampilan per modul (tahap 2 redesain)*
- Hanya lapisan CSS (`css/bygf-modules.css`) tanpa mengubah logika: warna profil di header, kartu Laporan, dan komponen modul mengikuti token tema.

### v9.0
*Redesain tahap 1*
- **Empat tema** (Editorial, Gelap Modern/Neon, Minimal, Playful) lewat token desain; semua tab ikut berubah tanpa menyentuh logika (`css/bygf-themes.css`).
- **Shell baru:** navigasi, header, halaman login, dan komponen dasar (`css/bygf-shell.css`).
- Ikon PWA 192/512 dan `manifest.json` yang benar.

> Catatan: rincian v9.0 dan v9.1 disusun dari isi berkas dan komentar kodenya karena keduanya tidak tercatat di changelog dalam aplikasi. Sebelum v9.0, riwayat v8.1–v8.9 ada di halaman "Lihat Riwayat Update" di Setelan.

---

## Roadmap v14–v16

Daftar ini disusun dari 27 ide pilihan pemilik (nomor `#` mengacu ke brainstorm 72 ide). Urutan prioritas proyek tetap **Stabilitas > Keamanan > Akurasi Data > Fungsionalitas > Performa > Tampilan**.
Tiap rilis dikerjakan dengan alur yang sama: prototipe dulu (bila ada tampilan baru) → implementasi bertahap → uji → zip berisi file yang berubah saja. Angka depan menandai tahap besar dan **bulannya**: v13 = Januari, v14 = Februari, v15 = Maret, dst. Rilis diberi label bulan sesuai angka versinya, kapan pun dikerjakan. Rilis di dalamnya bernomor 14.1, 14.2, dan seterusnya.

### 🚀 v14 — Februari 2027 · *Fondasi & Catat Cepat*
**Tujuan:** membuat mencatat setiap hari semudah mungkin dan memastikan data aman tersimpan.
Urutan kerja:
1. **#65 Offline penuh + indikator sinkron + penyelamat data offline** — penanda "tersimpan di HP / menunggu sinkron / tersinkron"; antrean perubahan saat offline; bila ada data offline yang belum tersimpan lalu device lain login, data itu tidak boleh hilang (rincian menunggu keputusan). *Fondasi untuk semua yang lain.*
2. **#22 Catat keuangan lewat teks bebas** — ketik "makan siang 18rb gopay", kolom terisi otomatis dan bisa dikoreksi sebelum disimpan.
3. **#12 Tombol cepat melayang (FAB)** — jalan pintas yang bisa diatur (transaksi, tugas, catatan); bersama #22.
4. **#26 Kategori kustom** — ikon dan warna sendiri (tanpa subkategori); data dan anggaran lama harus tetap kompatibel (dikerjakan hati-hati, dengan migrasi aman).
5. **#20 Laporan bulanan otomatis** — satu halaman: kategori terboros, perbandingan bulan lalu, ringkasan; memakai kategori dari #26.
6. **#55 Ringkasan pagi** — satu notifikasi berisi jadwal, tagihan, dan tugas hari ini.
7. **#56 Ringkasan malam** — pengingat "belum mencatat pengeluaran hari ini" plus rekap singkat.
8. **Penyegar visual ringan:** **#1** transisi antar tab, **#2** skeleton loading, **#8** animasi angka.

### 🚀 v15 — Maret 2027 · *Tampilan Milikmu & Pelengkap Fitur*
**Tujuan:** aplikasi terasa personal, ditambah fitur pelengkap yang berdiri sendiri.
Urutan kerja:
1. **#4 Beranda yang bisa disusun** — widget diseret, disembunyikan, dan diurutkan; pengaturan tersimpan per akun.
2. **#6 Tema otomatis menurut jam** dan **#9 ikon PWA mengikuti tema** (ikon launcher APK tetap satu).
3. **#13 Ilustrasi empty state** dan **#14 confetti di milestone**.
4. **#45 Pencarian lebih pintar** — filter jenis dan tanggal; hanya membaca data.
5. **#52 Wishlist** — foto dan harga, bisa dijadikan tujuan Tabungan.
6. **#39 Tracker absensi kuliah** — sisa jatah bolos per mata kuliah.
7. **#63 Wrapped bulanan** — memperluas Wrapped yang sudah ada.
8. **#67 Ekspor Excel/PDF** — laporan keuangan, jurnal, dan catatan.
9. **#72 Terjemahan English lengkap** — dikerjakan paling akhir agar teks dari rilis di atas ikut tercakup.

### 🚀 v16 — April 2027 · *Lanjutan (besar atau berisiko)*
**Tujuan:** fitur yang butuh perubahan besar, migrasi data, atau uji di perangkat sungguhan. Dikerjakan satu per satu, masing-masing dengan rencana pengamanan data lebih dulu.
1. **#41 Editor catatan kaya** — heading, checklist, tabel, gambar; butuh migrasi format catatan lama.
2. **#7 Pembuat tema sendiri** — pilih warna utama, token dan logo dibuat otomatis (termasuk mode gelap).
3. **#15 Layout tablet/desktop** — sidebar kiri menggantikan bottom-nav di layar lebar.
4. **#58 Widget Android** — butuh plugin native dan perubahan build APK; harus diuji di HP.
5. **#61 Asisten bahasa alami** — butuh layanan AI di luar aplikasi (biaya dan penyimpanan kunci API perlu diputuskan dulu).
6. **#71 Kunci aplikasi (PIN/sidik jari)** — diuji di HP sungguhan dan wajib ada jalur pemulihan agar pemilik tidak terkunci dari datanya sendiri.

### Ketergantungan penting
- #26 sebelum #20 (laporan memakai kategori baru).
- #65 sebelum #55/#56 (ringkasan sebaiknya memakai data yang sudah pasti tersinkron).
- #22 bersama #12 (FAB adalah pintu masuk catat cepat).
- #72 setelah semua teks baru selesai.
- #71 terakhir, setelah ada jalur pemulihan.

<details>
<summary>Arsip: roadmap lama (disusun sebelum v13, sebagian sudah terealisasi dengan nama lain)</summary>

Urutan prioritas tetap: **Stabilitas > Keamanan > Akurasi Data > Fungsionalitas > Performa > Tampilan**. Ini rencana, bisa digeser.

#### 🚀 v10.0 — Desember 2026 · *Tab baru: Sehat & Kebiasaan*
**Unggulan:** tab **Sehat** — pelacak kebiasaan harian (minum air, tidur, olahraga, ibadah, bebas jajan) dengan centang cepat, streak, dan kalender panas (heatmap) per bulan; terhubung ke maskot Bybi.
Pendukung:
1. Kunci aplikasi (PIN, dan sidik jari di APK).
2. Perketat Firebase Security Rules (tiap akun hanya ke `users/{uid}` miliknya).
3. Pemulihan otomatis dari snapshot bila data rusak atau sinkron gagal.
4. Halaman Kesehatan Data: cek transaksi ganda, saldo tidak cocok, data yatim.
5. Pengingat kebiasaan lewat notifikasi HP.
6. Uji otomatis dijalankan di GitHub Actions sebelum APK dibangun.

#### 🚀 v11.0 — Januari 2027 · *Tab baru: Dompet Pintar (Analitik Keuangan)*
**Unggulan:** tab **Analitik** — dasbor grafik interaktif: tren pemasukan/pengeluaran, kategori terboros, perbandingan bulan, laporan tahunan, dan **prediksi sisa uang bulan ini**.
Pendukung:
1. Budget per kategori dengan batas bulanan dan peringatan.
2. Pelacak langganan (Netflix, Spotify, dll.) dengan pengingat perpanjangan.
3. Foto struk dan tag pada transaksi.
4. Pencarian dan filter lanjutan di Riwayat (tanggal, nominal, dompet, kategori).
5. Ekspor Excel (.xlsx).
6. Target "no-spend day" dengan hitungan hari hemat.

#### 🚀 v12.0 — Februari 2027 · *Tab baru: Akademik*
**Unggulan:** tab **Akademik** — pusat urusan kuliah: kalkulator IPK/IPS dengan simulasi target nilai, jadwal ujian dengan hitung mundur, dan perencana belajar mingguan.
Pendukung:
1. Timer fokus (Pomodoro) terhubung ke tugas dan statistik waktu belajar.
2. Prioritas tugas otomatis (tenggat + bobot).
3. Widget "Hari ini" di layar utama Android.
4. Tampilan jadwal per minggu dan kalender tugas.
5. Kartu nilai per mata kuliah (komponen, bobot, nilai sementara).
6. Pengingat belajar sebelum ujian.

#### 🚀 v13.0 — Maret 2027 · *Fitur baru: Linimasa Hidup & "BYgf Wrapped"*
**Unggulan:** **Linimasa** — satu garis waktu per hari yang menggabungkan transaksi, tugas selesai, makanan, kebiasaan, mood, dan jurnal; plus **BYgf Wrapped** — ringkasan bulanan/tahunan bergaya "tahun ini kamu…" yang bisa dibagikan sebagai gambar.
Pendukung:
1. Buka Brankas dengan sidik jari (APK).
2. Cek kekuatan sandi, sandi dobel, dan pengingat ganti sandi lama.
3. Ekspor/impor Brankas terenkripsi untuk cadangan terpisah.
4. Tag dan pencarian penuh di Notes/Jurnal, plus grafik tren mood.
5. Foto pada jurnal harian.
6. Pencarian global lintas semua tab dengan filter jenis.

#### 🚀 v14.0 — April 2027 · *Bybi 2.0: Asisten Pribadi + Performa*
**Unggulan:** **Bybi Asisten** — ringkasan mingguan otomatis ("pengeluaranmu naik 12%, 2 tugas hampir lewat"), saran tindakan, level & XP, dan koleksi aksesori maskot yang dibuka lewat pencapaian.
Pendukung:
1. Pecah penyimpanan data (satu blob → beberapa bagian) agar sinkron lebih cepat, dengan migrasi aman dan backup otomatis.
2. Lazy load modul agar aplikasi cepat dibuka.
3. APK rilis bertanda tangan dengan cek pembaruan di dalam aplikasi.
4. Tema baru dan pilihan warna aksen sendiri.
5. Mode tampilan ringkas/lega dan penyempurnaan aksesibilitas.
6. Onboarding singkat dan pembaruan README serta panduan APK.

</details>

## Catatan Keamanan
- Kunci Firebase web (`apiKey`, dll.) memang publik; keamanan data bergantung pada **Firebase Security Rules** (batasi tiap akun hanya ke `users/{uid}`).
- Isi Brankas **hanya** tersimpan sebagai ciphertext (di perangkat, Firebase, dan backup JSON). Lupa kunci utama = isi tidak bisa dipulihkan.
- Jangan menyimpan kredensial pribadi di kode atau di repo.
- Bila memakai Netlify, tambahkan domainnya ke **Firebase → Authentication → Authorized domains**.

## Catatan Pengembangan
- Aplikasi statis (ES modules + skrip klasik), tanpa langkah build untuk versi web.
- Data per akun disimpan sebagai satu blob di `users/{uid}/appData`; perubahan harus tetap kompatibel dengan data lama.
- Setiap rilis: naikkan versi di footer `index.html`, `VERSION` di `sw.js`, dan tambahkan entri di `js/app/config.js` (Changelog).
