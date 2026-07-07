# Panduan Deployment Backend SISD (Google Apps Script)

Ikuti langkah-langkah berikut untuk menghubungkan frontend ini dengan database Google Spreadsheet.

## 1. Persiapan Google Spreadsheet
1. Buka [Google Sheets](https://sheets.new).
2. Beri nama spreadsheet Anda, misalnya: `Database SISD`.
3. Buka menu **Extensions** > **Apps Script**.

## 2. Setup Apps Script
1. Hapus semua kode di `Code.gs` dan ganti dengan isi file `backend-appscript/Code.gs` yang ada di project ini.
2. Sediakan Folder di Google Drive untuk menyimpan foto:
   - Buat folder baru di Google Drive.
   - Klik kanan folder > **Get link** > Ubah ke **Anyone with the link**.
   - Copy ID folder tersebut (karakter setelah `folders/` di URL).
3. Di dalam `Code.gs`, ganti `YOUR_GOOGLE_DRIVE_FOLDER_ID` dengan ID folder tadi.
4. Klik tombol **Save** (ikon disket).

## 3. Jalankan Inisialisasi
1. Di editor Apps Script, cari fungsi `initializeApp` di menu dropdown fungsi.
2. Klik tombol **Run**.
3. Berikan izin (Review Permissions) -> Pilih Akun -> Advanced -> Go to ... (unsafe) -> Allow.
4. Periksa Google Sheet Anda, tab baru (Guru, Siswa, dll) akan otomatis terbuat dengan header yang benar.

## 4. Deploy sebagai Web App
1. Klik tombol **Deploy** > **New Deployment**.
2. Pilih type: **Web App**.
3. Deskripsi: `SISD API v1`.
4. Execute as: **Me** (Email Anda).
5. Who has access: **Anyone** (Penting agar frontend bisa akses).
6. Klik **Deploy**.
7. **Copy Web App URL** yang muncul (berakhiran `/exec`).

## 5. Konfigurasi Frontend
1. Kembali ke AI Studio / Vercel.
2. Tambahkan Environment Variable:
   - Nama: `VITE_GAS_URL`
   - Nilai: *Paste URL Web App tadi*.
3. Restart server atau redeploy frontend.

## 6. Login Default
- **Username**: `admin`
- **Password**: `admin123`
*(Bisa diubah di fungsi `login` pada Code.gs)*
