import { App } from './core.js';

App.Config = {
    // ⚠️  GANTI dengan VAPID Key dari Firebase Console →
    //    Project Settings → Cloud Messaging → Web Push certificates
    VapidKey: 'GANTI_DENGAN_VAPID_KEY_KAMU',
    Firebase: { 
        apiKey: "AIzaSyCI32Fl3oFo8MqcFfaWOae73vbP-aKqqSw",
        authDomain: "bygf-6f77.firebaseapp.com",
        databaseURL: "https://bygf-6f77-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "bygf-6f77",
        storageBucket: "bygf-6f77.firebasestorage.app",
        messagingSenderId: "127025825709",
        appId: "1:127025825709:web:e6b75daea1f707c674c324",
        measurementId: "G-SWW4R8FHC1"
    },
    // Updated Default Categories based on user request image
    DefaultCategories: [
        { id: 'lainnya', name: 'Lainnya', icon: '📦' },
        { id: 'jajan', name: 'Jajan', icon: '🍿' },
        { id: 'uang_mingguan', name: 'Uang Mingguan', icon: '💵' },
        { id: 'shopping', name: 'Shopping', icon: '🛍️' },
        { id: 'gift', name: 'Gift', icon: '🎁' }
    ],
    AccountIcons: { cash: '💵', saldo: '🪪' },
    Changelog: [
        { version: 'v13.9.0', date: 'Januari 2027', items: [
            'Setting punya "🙈 Tampilan Tab": sembunyikan tab atau sub-tab yang sedang tidak kamu pakai, nyalakan lagi kapan saja. Pilihannya ikut akun dan sinkron di semua perangkat.',
            'Tab yang disembunyikan hilang dari menu, Beranda, dan pencarian, dan pengingatnya (notifikasi dan popup) ikut mati. Datanya tetap aman.'
        ] },
        { version: 'v13.8.0', date: 'Januari 2027', items: [
            'Kelola dirapikan: Utang pindah ke sub-tab Tagihan, dan Riwayat Penyesuaian Saldo pindah ke sub-tab Transfer (tombol melayang di Riwayat dihapus).',
            'Tab Alokasi dihapus. Datanya tidak ikut dihapus, jadi cadangan lama tetap aman.',
            'Catatan Kuliah kini punya pemilih semester: daftar mata kuliah, catatan, rangkuman, dan arsip mengikuti semester yang dipilih. Pilih "Semua semester" untuk melihat semuanya.'
        ] },
        { version: 'v13.7.0', date: 'Januari 2027', items: [
            'Kelola kini punya sub-tab seperti Kuliah: 💳 Tagihan (cicilan dan tagihan rutin), 🤝 Utang, 💸 Budget, dan ⇄ Transfer. Tab terakhir yang dibuka diingat, dan lencana merah di Tagihan menandai yang jatuh tempo dalam 3 hari.',
            'Rencana Budget bisa membatasi semua pengeluaran sekaligus: pilih "🌐 Semua Kategori" lalu isi batas mingguan atau bulanan. Kartunya selalu di paling atas, lengkap dengan sisa batas dan saran aman per hari.',
            'Muncul peringatan saat kamu mencatat pengeluaran yang membuat budget mana pun menyentuh 80% atau melewati batas. Transaksinya tetap tercatat. Peringatan "hampir habis" di Beranda ikut menghitung budget Semua Kategori.'
        ] },
        { version: 'v13.6.0', date: 'Januari 2027', items: [
            'Lima widget baru bergambar (APK): Being together kacamata, kaset, dan langit berawan, Precious, serta Jam + Kalender hitam.',
            'Tiga widget Being together menampilkan tanggal hari ini dan angka hari ke-N tahun ini yang berganti otomatis tiap hari. Latar memakai gambar masing-masing.',
            'Widget Precious menampilkan tanggal, hari ke-N, dan satu dari 7 kalimat motivasi yang berganti tiap hari, dengan latar hati buram.',
            'Widget Jam + Kalender: jam dan tanggal berjalan sendiri, kalender bulan ini menandai hari ini dengan lingkaran, dan ikon baterai mengikuti persentase baterai HP.',
            'Catatan: pergantian hari bergantung pada alarm Android yang tidak tepat waktu, jadi bisa terlambat beberapa menit; membuka BYgf juga menyegarkan widget.'
        ] },
        { version: 'v13.5.0', date: 'Januari 2027', items: [
            'Widget baru "Hari ini" (APK): total saldo dengan sub saldo di bawahnya, total cash, kuliah hari ini, dan tugas hari ini dalam satu widget yang bisa diubah ukurannya.',
            'Kotak ☐ di widget bisa diketuk langsung: di kuliah berarti Hadir, di tugas berarti selesai. Ketuk lagi untuk membatalkan. Ceklis langsung terlihat di widget, lalu diterapkan ke data aplikasi dan cloud saat BYgf dibuka berikutnya.',
            'Semua widget tampil lebih berwarna: latar gradasi per widget, lingkaran dekorasi dengan emoji, dan baris berupa kotak transparan.',
            'Widget Saldo kini menampilkan kotak per sub saldo dan cash di bawah total, menyesuaikan tinggi widget. Tombol 👁 menyembunyikan semua angka, termasuk di widget Hari ini.',
            'Catatan: jadwal dan tugas di widget hanya berlaku di hari yang sama; bila sudah berganti hari, buka BYgf sekali untuk memperbarui.'
        ] },
        { version: 'v13.4.0', date: 'Januari 2027', items: [
            'Kuliah kini punya jadwal terpisah per semester. Judul besar "SEMESTER N" di atas halaman menunjukkan semester yang sedang dilihat, lengkap dengan status Berjalan, Libur, Pratinjau, atau Arsip.',
            'Satu tombol gerigi ⚙️ untuk semua pengaturan: pilih semester, isi tanggal mulai dan selesai, serta ubah nama, hari, jam, dan ruangan matkul.',
            'Di luar tanggal semester dianggap libur: absensi dan pengingat kelas berhenti. Begitu semester berikutnya mulai, jadwal berganti otomatis. Minggu ke-1 untuk UTS dan UAS ikut tanggal mulai semester.',
            'Katalog matkul Semester 1 sampai 5 (Bisnis Digital) sudah terisi lengkap dengan kode dan SKS. Hari, jam, dan ruangan diisi sendiri sekitar H-7 sebelum kuliah, dan pengingat "Isi jadwal Semester N" muncul H-7, H-5, H-3, dan H-1 selama masih ada yang kosong.',
            'Jadwal, absensi, dan tugas lama tetap aman: jadwal lama otomatis menjadi Semester 1, dan matkul lama yang namanya sama dengan katalog hanya diberi kode tanpa membuat duplikat. Rekap kehadiran dihitung per semester.',
            'Perbaikan label bulan riwayat versi: nomor versi 13 berarti Januari 2027, 14 Februari, dan seterusnya.'
        ] },
        { version: 'v13.3.0', date: 'Januari 2027', items: [
            'Tagihan Rutin baru di Kelola: listrik, PDAM, WiFi, gas, dan lainnya dengan nominal yang berbeda tiap bulan. Isi nominal asli saat membayar, dibandingkan dengan bulan lalu dan rata-rata 3 bulan, lengkap dengan grafik.',
            'Bayar tagihan tercatat sebagai Pengeluaran (badge 🧾 Tagihan Rutin) dan benar-benar mengurangi saldo akun yang dipilih. Ditolak bila saldo kurang. Hapus transaksinya, tagihan kembali belum dibayar.',
            'Bukti pembayaran: lampirkan screenshot dari galeri, bisa ditambah atau diganti belakangan.',
            'Pengingat jatuh tempo H-3, H-1, dan hari-H; jam, mode, dan pilihan per tagihan diatur di Setelan > Notifikasi.'
        ] },
        { version: 'v13.2.1', date: 'Januari 2027', items: [
            'Pengingat setoran dipindah dari kartu Tabungan ke Setelan > Notifikasi: pilih tabungan mana yang diingatkan, di samping jam dan mode.'
        ] },
        { version: 'v13.2.0', date: 'Januari 2027', items: [
            'Halaman Masuk/Daftar didesain ulang: kartu lebih lapang, tab dengan pil geser, kolom isian dengan sorotan fokus, tombol bercahaya, dan logo tema di tampilan HP.',
            'Teks bantu yang berlebihan dihapus dari login, pengingat setoran Tabungan, dan label matkul di Lemari.'
        ] },
        { version: 'v13.1.0', date: 'Januari 2027', items: [
            'Tabungan dirombak: tiap tujuan punya foto sendiri (dari galeri, dikompres seperti Lemari), target nominal, batas tanggal, dan bisa digeser seperti carousel. Data tabungan lama tetap aman.',
            'Setoran harian, mingguan, atau bulanan: tiap periode yang sudah penuh dicoret di kalender setoran. Ada grafik dibanding rencana, rangkaian (streak), dan cincin progres yang bisa diketuk.',
            'Setor sekarang benar-benar mengurangi saldo asli (Cash atau dompet) dan ditolak bila saldo tidak cukup. Menarik mengembalikan uang ke akun yang dipilih.',
            'Pengingat setoran seperti paylater: notifikasi menjelang akhir periode, hilang otomatis begitu periode penuh. Bisa diatur di Pengaturan > Notifikasi.',
            'Tiap tema punya logo sendiri (10 tema): tampil di header, ikon tab, kartu pilihan tema, dan gambar Wrapped.',
            'APK: halaman Pembaruan kini menampilkan versi APK terpasang dan memberi peringatan jika lebih lama dari isi aplikasi. Build otomatis memeriksa semua nomor versi seragam.'
        ] },
        { version: 'v13.0.0', date: 'Januari 2027', items: [
            'Kuliah: minggu ke-8 ditandai UTS dan minggu ke-16 ditandai UAS (atur awal semester sekali), plus jadwal ujian per matkul dengan tanggal, jam, dan ruang.',
            'Kuliah: jadwal bisa dipindah ke tanggal lain (tombol 🔀). Jadwal rutin tetap ada, jadi minggu itu matkulnya muncul dua kali. Bisa dibatalkan kapan saja (↩️).',
            'Banner Beranda: tiap bulan (Januari sampai Desember) punya warna, animasi, dan kalimat sendiri. Bisa dimatikan di Pengaturan.',
            'Dua tema baru: Sakura (terang, merah muda) dan Kopi (gelap, espresso dan karamel).',
            'Logo BYgf kini tampil di lebih banyak tempat: ikon tab browser, banner, Pengaturan (Tentang), dialog Suara dan Scan, serta gambar Wrapped yang dibagikan.',
            'Bahasa: pilih Indonesia atau English di Pengaturan. Menu, formulir, Kuliah, Beranda, dan Keuangan sudah lengkap; modul lain menyusul bertahap (teks yang belum diterjemahkan tetap tampil Indonesia).'
        ] },
        { version: 'v12.10.0', date: 'Desember 2026', items: [
            'Teks tipis (keterangan kecil, tanggal, placeholder) kini lebih gelap/terang di semua 8 tema sehingga terbaca jelas, sebelumnya kontrasnya di bawah standar.',
            'Navigasi keyboard: setiap tombol dan tautan punya cincin fokus yang terlihat, dan tombol Esc menutup dialog teratas.',
            'Tombol simbol (✕, ◀, ▶) punya area sentuh 44px dan nama untuk pembaca layar. Layar sekarang bisa dicubit untuk diperbesar.',
            'Animasi ikut dimatikan bila "kurangi gerakan" aktif di perangkat.'
        ] },
        { version: 'v12.9.0', date: 'Desember 2026', items: [
            'Kartu dompet bawaan: 8 gambar kartu (GoPay, DANA, SeaBank, ShopeePay, myBCA, Bank INA, Krom Bank, OVO) sudah disertakan di aplikasi dan langsung dipakai otomatis oleh dompet bawaan serta dompet kustom bernama BCA, Bank INA, atau OVO. Tidak butuh internet.',
            'Di Ubah kartu ada pilihan kartu bawaan (ketuk untuk memilih), opsi "Tanpa gambar", atau tetap bisa memakai link gambar sendiri. Tombol "Bawaan" mengembalikan kartu seperti semula.',
            'Kartu pendek (rasio sampai 3,3:1) kini ditampilkan utuh tanpa terpotong.'
        ] },
        { version: 'v12.8.1', date: 'Desember 2026', items: [
            'Kartu dompet kini menyesuaikan gambar: tinggi kartu mengikuti rasio gambar (tidak lagi terpotong), dengan batas wajar agar tumpukan tetap rapi. Bagian kartu yang terlihat di tumpukan tetap sama untuk semua kartu.'
        ] },
        { version: 'v12.8.0', date: 'Desember 2026', items: [
            'Kartu dompet bertumpuk ala dompet digital: Rincian Saldo kini berupa tumpukan kartu (Cash + semua dompet) dengan lencana saldo di tiap kartu. Ketuk kartu untuk membukanya (saldo besar + tombol Ubah kartu), ketuk lagi untuk menutup.',
            'Gambar kartu dari link: tiap dompet (termasuk Cash dan dompet bawaan) bisa diberi gambar kartu dengan menempel link gambar dari Google. Link hasil Google Images dan link Google Drive dirapikan otomatis; tanpa gambar, kartu berwarna otomatis dengan logo dan nama.',
            'Logo dompet kini bisa juga dari link gambar (selain upload). Bila gambar tidak bisa dimuat, tampilan otomatis kembali ke emoji/warna.'
        ] },
        { version: 'v12.7.0', date: 'Desember 2026', items: [
            'Logo dompet dari gambar: di Pengaturan › 👛 Dompet, tiap dompet bisa diberi logo dengan memilih gambar dari galeri. Gambar otomatis dipotong persegi dan dikecilkan (96 px) agar ringan dan ikut tersinkron.',
            'Dompet bawaan (SeaBank, KromBank, GoPay, DANA, ShopeePay) kini juga bisa diganti logo/emojinya, dan bisa dikembalikan ke bawaan lewat tombol "Bawaan". Namanya tetap, agar data lama tidak terganggu.',
            'Logo tampil di Rincian Saldo, Riwayat Transfer, dan lencana akun pada Riwayat Transaksi (kini menyebut nama dompet). Daftar pilihan (dropdown) tetap memakai emoji karena browser tidak bisa menampilkan gambar di sana.'
        ] },
        { version: 'v12.6.0', date: 'Desember 2026', items: [
            'Tabungan: setor kini benar-benar memotong saldo akun (Cash/dompet) dan tarik menambahkannya. Akun wajib dipilih, ada pratinjau saldo sebelum → sesudah, dan notifikasi menyebut saldo yang berubah.',
            'Catatan tabungan lama yang belum terhubung ke akun punya tombol 🔗 untuk menghubungkannya, supaya saldonya ikut berubah.',
            'Perbaikan: setor/tarik dari dompet kustom kini tersimpan benar, dan Sinkron Saldo ikut menghitung setoran tabungan.',
            'Brankas: form lengkap — Nama app/situs, Akun, Username/email, Nomor, Sandi, PIN, dan Catatan khusus bebas (beberapa baris). Semua bisa disalin; Sandi dan PIN disembunyikan sampai ditampilkan. Pencarian mencakup akun dan nomor. Data lama tetap aman.'
        ] },
        { version: 'v12.5.0', date: 'Desember 2026', items: [
            'Dompet kustom: tambah dompet sendiri (mis. BCA, Jago, OVO) di Pengaturan › 👛 Dompet, lengkap dengan ikon. Bisa diubah namanya kapan saja.',
            'Dompet baru otomatis muncul di semua tempat: Catat Transaksi, Transfer, Edit, Template Cepat, Filter Riwayat, Rincian Saldo, Sinkron Saldo, Tabungan, dan Catat Makanan.',
            'Catat dengan Suara mengenali nama dompet kustom (mis. "transfer dari BCA ke DANA 500 ribu").',
            'Aman untuk data lama: dompet bawaan tidak berubah dan dompet yang sudah dipakai transaksi tidak bisa dihapus (hanya diganti nama) agar saldo tidak bergeser.'
        ] },
        { version: 'v12.4.0', date: 'Desember 2026', items: [
            'Catat dengan Suara (baru): tombol 🎤 Suara di Catat Transaksi. Ucapkan atau ketik, mis. "hari ini beli kopi 25 ribu pakai dana, transfer dari seabank ke gopay 500 ribu" — langsung jadi beberapa draf transaksi/transfer.',
            'Pengurai bahasa Indonesia: paham angka (25 ribu, 25rb, 2,5 juta, dua puluh lima ribu), tanggal (hari ini, kemarin, 3 hari lalu, tanggal 5), akun (Cash, SeaBank, KromBank, GoPay, DANA, ShopeePay), masuk/keluar/transfer/top up/tarik tunai, dan kategori otomatis.',
            'Selalu ada pratinjau: nominal, tanggal, akun, kategori, keterangan bisa diedit dan draf bisa dibuang; tidak ada yang tersimpan sebelum menekan Simpan. Nama bank yang tidak ada di aplikasi diberi peringatan.',
            'Bila mikrofon browser tidak tersedia (mis. di APK), dikte lewat ikon 🎤 di keyboard HP lalu tekan Proses.'
        ] },
        { version: 'v12.3.0', date: 'Desember 2026', items: [
            'Tab Lemari ditata ulang: 7 sub-tab dirapikan jadi 4 (Lemari, Outfit, Harian, Bawaan) dengan sakelar kecil di dalamnya (Koleksi | Cuci, Padu Padan | Plan, Hari Ini | Riwayat). Semua fitur lama tetap ada.',
            'Koleksi lebih ringkas: 3 kolom foto, pencarian + urutan sejajar, kategori bisa digeser; Cuci menampilkan jumlah di sakelar dan "Masih aman" bisa dilipat.',
            'Hari Ini: tombol Simpan catatan/Hapus kini di atas daftar pilihan dan grid lebih padat.',
            'Riwayat gaya Riwayat Keuangan: dikelompokkan per tanggal beserta pakaian yang dipakai hari itu, navigasi bulan, cari pakaian, ketuk hari untuk mengubah. Statistik lama tetap ada di tombol "Statistik".'
        ] },
        { version: 'v12.2.0', date: 'Desember 2026', items: [
            'Lemari › Bawaan (baru): daftar barang yang harus dibawa dari templat (tas kuliah, perjalanan, olahraga, ibadah, dll.), centang saat dimasukkan ke tas, reset untuk dipakai ulang, dan tombol "Dari Plan Outfit" untuk menambah pakaian yang sudah direncanakan',
            'Tugas › Hari Penting (baru): hitung mundur ulang tahun, anniversary, ujian, dan hari lain (sekali atau tiap tahun, lengkap dengan "ke-N"); tampil juga di kartu Beranda',
            'Tabungan: target tanggal opsional; app menghitung perlu menabung berapa per minggu/bulan dan memproyeksikan kapan target tercapai dari laju 30 hari terakhir',
            'Setelan › Notifikasi: pengingat baru "Hitung mundur hari penting" (H-sekian dan hari-H, jam dan jumlah hari bisa diatur) serta "Bawaan belum lengkap" (malam sebelum tanggal daftar), keduanya Mati / Biasa / Stay'
        ] },
        { version: 'v12.1.0', date: 'November 2026', items: [
            'Wrapped: pilih periode sendiri (bulan apa saja, tahun, atau Semua waktu), lalu tekan Putar; kilas balik tampil sebagai popup beranimasi dengan perpindahan kartu, angka berhitung naik, jeda/lanjut, geser, dan simpan gambar',
            'Plan Outfit kini berupa kalender bulanan: tanggal yang punya rencana menampilkan paduan pakaiannya; ketuk tanggal untuk melihat, menambah, atau mengubah rencana',
            'Beranda: kartu "Outfit hari ini" muncul bila ada Plan Outfit hari ini, lengkap dengan tombol Pakai sekarang',
            'Setelan › Notifikasi: pengingat baru "Outfit dari Plan hari ini" (Mati / Biasa / Stay, jam bisa diatur, bawaan 07:00); hilang saat outfit dicatat'
        ] },
        { version: 'v12.0.0', date: 'November 2026', items: [
            'Wrapped (Laporan › Wrapped): kilas balik bulanan atau tahunan dari Keuangan, Tugas, Kuliah, Makan, Lemari, Sholat, Jurnal, dan Tabungan dalam kartu geser; tiap kartu bisa disimpan sebagai gambar PNG',
            'Lemari › Plan Outfit: rencanakan pakaian untuk hari tertentu, sekali saja di satu tanggal atau berulang mingguan; ketuk "Pakai sekarang" untuk mencatatnya ke Pakaian Hari Ini',
            'Pengingat outfit di Lemari kini menampilkan rencana outfit hari itu bila ada'
        ] },
        { version: 'v11.4.2', date: 'November 2026', items: [
            'Setelan: kotak Notifikasi kini bisa dilipat (tertutup secara bawaan) dan dipindah ke bawah Pengaman & Cadangan Data'
        ] },
        { version: 'v11.4.1', date: 'November 2026', items: [
            'Tabungan: setor memotong Cash/dompet yang dipilih, tarik mengembalikan ke Cash/dompet pilihan (atau "Tanpa mengubah saldo"); saldo awal tabungan juga bisa diambil dari akun',
            'Saldo tabungan tetap tidak masuk total saldo; hanya perpindahan uangnya yang mengubah Cash/dompet'
        ] },
        { version: 'v11.4.0', date: 'November 2026', items: [
            'Sub-tab baru Keuangan › Tabungan: beberapa tabungan (nama, ikon, target opsional), setor, tarik, dan riwayat',
            'Saldo tabungan berdiri sendiri — tidak masuk ke Cash, Saldo, total saldo, Alokasi, Laporan, maupun widget'
        ] },
        { version: 'v11.2.0', date: 'November 2026', items: [
            'Notifikasi: tiap jenis punya 3 mode — Mati, Biasa (bisa digeser), Stay (tidak bisa digeser, hilang otomatis saat urusannya selesai: tugas dicentang, absen/outfit/transaksi dicatat, dst.)',
            'Setelan Notifikasi dirapikan jadi kartu sendiri per kategori; semua notifikasi (termasuk popup di dalam aplikasi) bisa diatur dari sini',
            'Pengingat baru di Lemari: isi outfit hari ini (default 18.00), hilang bila Pakaian Hari Ini sudah dicatat',
            'Perbaikan APK: build CI kini benar-benar memasang widget homescreen, plugin native, dan sidik jari (langkah apply.py sebelumnya belum dipanggil)'
        ] },
        { version: 'v11.1.0', date: 'November 2026', items: [
            'Brankas: buka dengan sidik jari (APK) — kunci utama tetap jadi cadangan; ekspor/impor Brankas terenkripsi ke berkas terpisah',
            'Widget homescreen (APK): Tugas, Saldo (bisa disembunyikan), Jadwal Kuliah (lanjut ke besok bila hari ini selesai), Pakaian, dan Catatan cepat',
            'Badge angka di ikon aplikasi (tugas jatuh tempo + pakaian waktunya dicuci) dan tombol izin latar belakang agar pengingat tidak dimatikan sistem',
            'Cadangan otomatis ke folder HP (Documents/BYgf, 7 berkas terakhir) dan cek pembaruan APK dari GitHub Releases',
            'Kesehatan Data di Setelan: transaksi ganda, id kembar, saldo minus, data yatim, ukuran data; perbaikan aman (snapshot dulu, ganda masuk Sampah)',
            'Pemulihan otomatis bila data cloud rusak (dari cadangan lokal, riwayat, atau snapshot) dan kirim ulang otomatis bila sinkron gagal',
            'Penyimpanan lokal besar (IndexedDB) untuk cadangan data dan snapshot; Chart.js dan jsPDF dimuat hanya saat dipakai sehingga aplikasi lebih cepat dibuka',
            'Aturan Firebase siap pakai di folder firebase/ (tiap akun hanya ke data miliknya); perlu ditempel manual di Firebase Console'
        ] },
        { version: 'v11.0.0', date: 'November 2026', items: [
            'Tema baru: Bybi — terang mint; menu bawah dan sidebar diganti maskot robot Bybi di pojok kanan bawah. Ketuk = bicara + animasi, tahan = menu navigasi melingkar',
            'Maskot bereaksi otomatis saat ada lencana baru di menu (Tugas, Kuliah, Makan, Lemari) dan tidur bila lama tidak disentuh',
            'Tema baru: Malam — biru malam dengan sidebar kaca; tiap menu punya submenu akordeon, bisa diciutkan jadi rel ikon, di HP berupa laci dari kiri',
            'Lemari: sub-tab baru Padu Padan — susun outfit di boneka dengan foto asli, kemeja bisa dibuka (kancing/resleting) dengan kaos di dalam, simpan outfit, dan "Pakai hari ini" langsung tercatat',
            '27 pakaian (kemeja, kaos, jaket, celana) dari fotomu bisa diimpor sekali tekan lewat banner di Lemari; namanya bisa diubah lewat Ubah',
            'Tema lama tidak berubah; data dan fitur yang sudah ada tetap utuh'
        ] },
        { version: 'v9.13.0', date: 'November 2026', items: [
            'Tab baru: Sholat — jadwal sholat sampai tingkat kecamatan (dihitung di perangkat, tanpa internet), checklist harian dengan batas waktu dan sisa waktu, sunnah & puasa, qadha, rekap setahun, capaian, dan mode Ramadan',
            'Pengingat HP 30 menit setelah waktu sholat bila belum dicatat (di Setelan > Pengingat di HP), serta kartu Sholat di Beranda',
            'Data Sholat tersimpan di akun dan ikut backup'
        ] },
        { version: 'v9.12.0', date: 'November 2026', items: [
            'Tab baru: Lemari — Cek Lemari (isi lemari dengan foto, kategori, pencarian, urutan), Hari Ini (catat pakaian yang dipakai), Cuci, dan Riwayat',
            'Tingkat kotor dihitung otomatis: Bawahan dan Kaos 5× pakai; Atasan 3× (0–1 matkul) atau 2× (2+ matkul) mengikuti jadwal Kuliah',
            'Lencana jumlah pakaian yang waktunya dicuci di menu Lemari, padu padan favorit, barang lama tak dipakai, dan pencarian global ikut mencakup Lemari',
            'Data Lemari tersimpan di akun dan ikut backup'
        ] },
        { version: 'v9.11.0', date: 'November 2026', items: [
            'Keuangan: fitur Target dihapus dari tampilan (data target lama tetap tersimpan aman)',
            'Kuliah: sub-tab jadi 2 — Kuliah dan Catatan; Ringkasan, Catat, Rangkuman, dan Arsip kini menjadi sub-tab di dalam Catatan',
            'Makan: disederhanakan jadi Hari Ini (catat makanan, rating per makan, wishlist) dan Riwayat; baru: penanda Nasi sendiri / Beli nasi / Tanpa nasi dan hitungan bulanan',
            'Notes: kolom Hal baik, Masalah, Pelajaran, dan Rencana besok kini muncul setelah tombolnya ditekan (kolom yang sudah berisi tetap terbuka)',
            'Setelan: Kategori Kustom, Pengingat di HP, dan Pengaman & Cadangan Data menjadi kotak lipat seragam dengan garis tepi',
            'Beberapa teks keterangan dihapus agar tampilan lebih ringkas'
        ] },
        { version: 'v9.10.3', date: 'November 2026', items: [
            'Dasbor Input: tata letak satu kolom penuh berurutan — Rincian Saldo per Dompet, Masuk/Keluar bulan ini, Quick Respons, lalu form Catat Transaksi'
        ] },
        { version: 'v9.10.2', date: 'November 2026', items: [
            'Dasbor Input: Rincian Saldo per Dompet dan Quick Respons dipindah ke atas form Catat Transaksi (berdampingan di layar lebar); tidak ada lagi tampilan terpotong di Windows',
            'Setelan: "Cadangan & Sampah" digabung ke "Pengaman & Cadangan Data", dan judulnya kini berupa tombol lipat yang lebih nyaman ditekan'
        ] },
        { version: 'v9.10', date: 'November 2026', items: [
            'Daftar pengingat di HP kini terlipat; pratinjau & keterangan panjang dihapus',
            'Brankas: kategori Facebook, Instagram, Gmail, Game, Other dengan logo dari web (cadangan emoji bila offline)',
            'Dasbor Input ditata ulang: statistik di atas, form & panel samping 2 kolom',
            'Tab Tugas: kartu "Hari ini" (tugas hari ini + terlambat) di paling atas',
            'Quick Respons: chip tetap terlihat, form tambah/ubah template di dalam Kelola terlipat; Pengaman Data + Import/Export digabung & terlipat',
            'Brankas: bisa menambah & menghapus kategori sendiri (tersimpan terenkripsi)',
            'Bayar Tagihan & Utang-Piutang: pilih Cash atau e-wallet dengan saldo masing-masing',
            'Statistik kehadiran dihapus'
        ] },
        { version: 'v9.9', date: 'November 2026', items: [
            'Brankas Sandi menggantikan panel Admin dan hanya untuk akun admin (akun admin kini hanya melihat Brankas): simpan kata sandi pribadi, terenkripsi AES-256 dengan kunci utama milikmu (tidak disimpan di mana pun), kunci otomatis, salin sandi dengan penghapusan clipboard, dan generator sandi acak',
            'Keamanan: sandi akun tidak lagi disimpan polos di database; sandi polos peninggalan versi lama dihapus otomatis saat login',
            'Mode offline: aplikasi tetap terbuka dan formulir tetap bisa diisi tanpa internet; perubahan tersimpan di perangkat dan dikirim otomatis saat online kembali (ada penanda "belum tersinkron")',
            'Layar pembuka animasi logo saat aplikasi dibuka; tampilan mentah sebelum gaya termuat tidak lagi terlihat',
            'Fitur lucu: maskot Bybi (mood & streak harian), 9 lencana dengan konfeti, kartu "Hari ini di masa lalu", roda "Makan apa?", dan satu kejutan tersembunyi',
        ] },
        { version: 'v9.8', date: 'November 2026', items: [
            'Pengingat di HP (aplikasi Android): notifikasi tetap muncul walau aplikasi ditutup — isi keuangan harian, tagihan & cicilan, transaksi otomatis, tugas, deadline tugas kuliah, 30 menit sebelum kuliah, catat absen, dan laporan mingguan',
            'Setelan → "Pengingat di HP": pilih jam dan nyalakan/matikan tiap jenis; ada pratinjau jadwal (juga di browser)',
            'Tagihan & Cicilan kini punya tanggal jatuh tempo bulanan dengan penanda hari tersisa',
            'Notes: draf jurnal tidak hilang saat aplikasi ditutup, baris ganda di Riwayat diperbaiki, label rating terbaca di tema gelap',
        ] },
        { version: 'v9.7', date: 'November 2026', items: [
            'Beranda "Hari Ini": jadwal kuliah, tugas, jadwal makan, saldo, dan jurnal dalam satu layar (jadi halaman awal)',
            'Pencarian global: tekan / atau Ctrl+K, atau ikon kaca pembesar di atas',
            'Target Tabungan (tab Keuangan → Target) dengan setoran, penarikan, riwayat, dan kebutuhan per bulan',
            'Statistik kehadiran per mata kuliah dengan peringatan batas absen',
            'Tugas kuliah tampil di tab Tugas; catatan makanan bisa dicatat sebagai pengeluaran di Keuangan',
            'Pengaman data: snapshot otomatis mingguan, pengingat backup file, dan pengingat jurnal di popup dalam aplikasi',
            'Bisa dibuka offline (service worker, tanpa notifikasi push)'
        ] },
        { version: 'v9.6', date: 'November 2026', items: [
            'Catatan Kuliah dipindah ke tab Kuliah (Ringkasan, Catat, Rangkuman, Arsip); sub-tab Tugas, Alat, dan Mata Kuliah dihapus',
            'Daftar mata kuliah Catatan Kuliah kini sama dengan tab Kuliah; matkul lama digabung otomatis berdasarkan nama dan catatan tetap utuh',
            'Notes kini jurnal harian: rating hari ini, hal baik, masalah, pelajaran, rencana besok, dan catatan bebas; catatan lama ada di "Catatan Bebas"',
            'Semua notifikasi di luar aplikasi dihapus; pengingat hanya berupa popup di dalam aplikasi'
        ] },
        { version: 'v9.5', date: 'November 2026', items: [
            'Tab Task diganti nama menjadi Tugas; sapaan, tombol Notifikasi, serta sub-tab Statistik dan Fokus dihapus',
            'Teks penjelasan di tab Kuliah, Makan, dan Setelan dihapus agar lebih ringkas',
            'Dua tema baru: Laut (terang, menu di atas) dan Senja (gelap hangat, rel ikon)',
            'Notifikasi browser dan toast deadline dihapus; pengingat kini hanya berupa popup di dalam aplikasi saat masuk'
        ] },
        { version: 'v9.4', date: 'November 2026', items: [
            'Brand kit baru: ikon aplikasi, logo "by", wordmark "bygf", dan ikon navigasi SVG (ikut warna tema)'
        ] },
        { version: 'v9.3', date: 'November 2026', items: [
            'Kode Tugas Pro lama dihapus (fitur sudah ada di tab Task); data lama di akun tetap aman',
            'Ikon aplikasi baru (termasuk ikon maskable untuk Android) dan favicon',
            'Tampilan popup dan halaman di keempat tema diperiksa dan dirapikan'
        ] },
        { version: 'v9.2', date: 'November 2026', items: [
            'Task & Daily digabung menjadi satu tab "Task": proyek, tag, subtugas, jam pengingat, pengulangan, kalender, statistik, dan fokus',
            'Data Tugas Pro lama dipindahkan otomatis (sekali) ke akun; semua tersimpan di Firebase per akun',
            'Navigasi bawah baru di HP: 4 tab utama + tombol "Lainnya"',
            'Perbaikan tampilan: gaya dasar global dikembalikan, kartu Laporan, profil di tema gelap'
        ] },
        { version: 'v8.9', date: 'November 2026', items: [
            'Empat tab baru: Daily (to-do + pengingat + tugas berulang), Catatan Kuliah, Makan (jadwal & jurnal makanan), dan Notes (editor catatan umum)',
            'Data tab baru tersinkron ke akun Firebase yang sama dan ikut Backup/Restore JSON (dengan validasi & konfirmasi sebelum menimpa)',
            'Perbaikan: shortcut "N" di Tugas Pro tidak lagi membajak ketikan di tab lain',
            'Kode dipecah ke folder css/ dan js/ supaya lebih mudah dirawat'
        ] },
        { version: 'v8.8', date: 'September 2026', items: [
            'Perbaikan bug besar: nambah/ubah data di tab Kuliah (absen, tugas, dll) sebelumnya selalu "nyeret" balik ke tab Keuangan — sekarang gak lagi',
            'Tab Task: tugas yang diselesaikan hari ini sekarang tetap muncul di grup "Selesai" pada tampilan Hari Ini, gak ngilang gitu aja',
            'Tab Task: benerin render pas pertama buka tab (dulu kadang harus pencet filter dulu biar tugas kelihatan)',
            '"Kecualikan dari Budget" dihapus dari form Tambah Transaksi — cukup diatur & ditandai di Riwayat/Edit transaksi'
        ]},
        { version: 'v8.7', date: 'September 2026', items: [
            'Tab Kuliah (jadwal, absensi/kehadiran, tugas kuliah) sekarang ikut sinkron ke akun — sebelumnya cuma tersimpan di HP masing-masing',
            'Backup Manual (.json) sekarang lengkap: transfer, utang/piutang, template cepat, dan data Kuliah ikut ke-backup & ke-restore',
            'Perbaikan bug Tugas Pro: tugas berulang yang ditandai selesai lewat halaman edit sekarang ikut maju ke jadwal berikutnya, sama seperti lewat checklist',
            'Tugas (Pro & Kuliah) yang sudah selesai sekarang nampilin kapan tepatnya diselesaikan',
            'Popup "Jadwal Kamu Hari Ini" sekarang gabungin tugas Tugas Pro & deadline tugas Kuliah dalam satu tampilan'
        ]},
        { version: 'v8.6', date: 'September 2026', items: [
            'Filter Riwayat sekarang bisa per sub-dompet spesifik (SeaBank, KromBank, GoPay, DANA, ShopeePay) atau semua Saldo',
            '2 tema baru: Biru Abu (slate) & Kuning Abu (stone/amber)',
            'Alokasi: Laporan Akhir Bulan per pos lengkap sisa/lebihnya',
            'Laporan: bisa geser bulan/minggu pakai tombol ◀ ▶',
            'Bersihin beberapa kalimat deskripsi yang dianggap gak perlu',
            'Footer versi dirapikan + halaman arsip update (ini!) ditambahkan'
        ]},
        { version: 'v8.5', date: 'Agustus 2026', items: [
            'Tab baru "Laporan": filter Bulanan/Mingguan/Custom, grafik pengeluaran harian (nunjukin tanggal paling boros), breakdown per kategori, export PDF proper (kop, tanggal terbit, tabel kategori & transaksi)',
            'Riwayat Penyesuaian Saldo dipisah jadi tombol mengambang di tab Riwayat, sekarang bisa diedit & dihapus',
            'Tab Alokasi: ringkasan total gabungan, donut chart pembagian pos, saran jatah harian sisa bulan berjalan',
            'Pemetaan kategori bisa dikecualikan total dari Alokasi ("Di Luar Budget")',
            'Kategori custom sekarang langsung kepake begitu app kebuka, gak perlu nambah transaksi dulu'
        ]},
        { version: 'v8.4', date: 'Agustus 2026', items: [
            'Tambah KromBank sebagai sub-dompet',
            'Hapus kategori Sekolah',
            'Notifikasi budget/transaksi otomatis: ada opsi "Jangan tampilkan lagi hari ini"',
            'Transfer antar sub-dompet Saldo (misal SeaBank ke GoPay) sekarang bisa',
            'Ikon sub-dompet disesuaikan sama logo aslinya (SeaBank, ShopeePay)'
        ]},
        { version: 'v8.3', date: 'Agustus 2026', items: [
            'Tab Alokasi Budget baru: pembagian 50/20/30 (Kebutuhan Pokok, Kuliah & Transport, Fleksibel & Hiburan)',
            'Transaksi bisa ditandai "Kecualikan dari Budget"'
        ]},
        { version: 'v8.2', date: 'Agustus 2026', items: [
            'Sub-dompet e-wallet (GoPay, DANA, ShopeePay, SeaBank) buat akun Saldo, rincian per dompet di Dashboard',
            'Transfer prioritas Saldo → Cash sebagai default',
            'Fitur Quick Respons: template transaksi cepat, sekali tap tinggal isi nominal',
            'Fitur Sinkronkan Saldo: rekonsiliasi saldo di app vs kenyataan',
            'Fitur Target Impian dihapus'
        ]},
        { version: 'v8.1', date: 'Juli 2026', items: [
            'Popup "Perlu Perhatian" pas buka app: alert budget hampir habis + konfirmasi transaksi otomatis sebelum beneran tercatat',
            'Transaksi otomatis (recurring) sekarang fleksibel: interval custom (misal tiap 3 bulan), tanggal mulai & berakhir'
        ]},
        { version: 'v8.0', date: 'Juli 2026', items: [
            'Detail transaksi di Riwayat nunjukin sisa saldo saat itu (cash & saldo terpisah, ada tombol rincian)',
            'Perbaikan bug perhitungan saldo yang gak sinkron sama transfer'
        ]},
        { version: 'v7.x', date: 'Juli 2026', items: [
            'Fitur Input Cepat dari Screenshot: baca mutasi otomatis dari galeri (OCR), bisa banyak sekaligus',
            'Perbaikan bug Tugas Pro: render crash pas data sync, drag-handle bikin tap gak kebaca di HP',
            'Sistem antrian notifikasi: popup gantian gak numpuk, 1x tampil per reload'
        ]},
        { version: 'v6.x', date: 'Juni 2026', items: [
            'Tugas Pro digabung jadi satu file sama Keuangan Pro',
            'Sistem tema custom: 6 preset (Klasik, Midnight, Sunset, Forest, Mono, Aurora)',
            'Fitur premium & sistem notifikasi push dihapus total, semua fitur gratis buat semua orang',
            'Intro video dihapus'
        ]}
    ],
    FreeLimits: { budget: 3, recurring: 3, historyMonths: 3 }
};
