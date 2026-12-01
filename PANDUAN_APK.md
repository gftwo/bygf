# Panduan APK BYgf

APK dibangun otomatis oleh GitHub Actions (`.github/workflows/android.yml`). Tidak perlu Android Studio.

## Pasang tanpa hapus aplikasi (update langsung)

Android hanya mau menimpa aplikasi bila **kunci tanda tangan** APK baru sama dengan yang terpasang.
Karena itu workflow memakai satu kunci tetap yang disimpan di GitHub Secrets.

### Sekali saja: isi 3 Secret

1. Buka repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Buat 3 secret dengan nilai dari file `kunci-bygf-RAHASIA.txt`:

| Name | Isi |
|---|---|
| `BYGF_KEYSTORE_B64` | satu baris panjang (isi file kunci, base64) |
| `BYGF_KEYSTORE_PASSWORD` | kata sandi kunci |
| `BYGF_KEY_ALIAS` | `bygf` |

3. Hapus `kunci-bygf-RAHASIA.txt` dari komputermu setelah menyimpannya di tempat aman (pengelola kata sandi).
   **Jangan masukkan ke repo.** Jika kunci hilang, kamu harus hapus-pasang aplikasi sekali lagi.

### Membangun APK

1. Tab **Actions** → **Build APK Android** → **Run workflow** (atau beri tag `apk-…`).
2. Setelah hijau, APK muncul di **Releases** (nama `BYgf-vX.Y.Z.apk`) dan di *Artifacts* run tersebut.
3. Di HP: buka Releases → unduh APK → pasang. Atau di aplikasi: **Setelan → Pembaruan aplikasi → Cek pembaruan**.

### Pertama kali setelah kunci tetap dipasang

APK lama yang terpasang memakai kunci acak, jadi **hapus-pasang satu kali terakhir**. Sebelumnya ekspor cadangan di
Setelan → Pengaman & Cadangan Data (data utama tetap aman di Firebase). Setelah pasang ulang, aktifkan lagi sidik jari
Brankas. Mulai dari APK berikutnya, cukup pasang di atas yang lama.

## Hal yang perlu diperhatikan

- Nomor build (`versionCode`) naik otomatis tiap run, jadi Android selalu menerima APK baru sebagai pembaruan.
- Rilis (Release) hanya dibuat bila ketiga Secret terisi. Tanpa Secret, workflow tetap membuat APK, tapi dengan kunci
  acak, dan memberi peringatan di log.
- Tag Release memakai versi `package.json` (mis. `v12.1.0`); itulah yang dibandingkan fitur Cek pembaruan di aplikasi.
  Menjalankan ulang workflow untuk versi yang sama hanya mengganti berkas APK di Release itu.
- Repo ini publik, jadi APK di Releases bisa diunduh siapa saja. Kunci tanda tangan **tidak** ada di dalam APK.
- Izinkan "Pasang aplikasi dari sumber ini" untuk peramban/pengelola berkas yang kamu pakai mengunduh APK.
