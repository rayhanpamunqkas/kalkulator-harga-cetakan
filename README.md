# Kalkulator Harga Cetakan

Aplikasi web (Next.js 14, App Router) untuk menghitung estimasi harga set
cetakan (U Ditch, Box Culvert, Full/Half Slab, Sepatu Pancang,
Marine-Hexagon, Lainnya) dengan Google Sheets sebagai database untuk
akun pengguna & parameter admin.

## 1. Instalasi

```bash
npm install
cp .env.local.example .env.local
```

Isi `.env.local` (lihat bagian 3 di bawah untuk cara mendapatkan kredensial
Google Sheets).

```bash
npm run dev
```

Buka http://localhost:3000

## 2. Struktur halaman

```
/              -> Landing page + login (background foto full-screen)
/register      -> Pendaftaran akun baru (otomatis role "user")
/menu          -> Menu pilihan jenis cetakan (setelah login)
/calculator/[type]
               -> Kalkulator (tampilan berbeda untuk admin & user)
                  type: u-ditch | box-culvert | full-half-slab |
                        sepatu-pancang | marine-hexagon | lainnya
/profile       -> Pengaturan profil (foto, nama, email)
```

## 3. Setup Google Sheets sebagai database

1. Buat Google Spreadsheet baru.
2. Buat 2 tab/sheet dengan nama PERSIS seperti berikut:

   **Sheet "Users"** (baris 1 = header, data mulai baris 2):
   | A (username) | B (passwordHash) | C (role) | D (name) | E (email) | F (photoURL) |
   |---|---|---|---|---|---|

   Untuk membuat akun admin pertama kali secara manual, isi kolom `role`
   dengan `admin`. Kolom `passwordHash` harus berisi hasil bcrypt — cara
   termudah adalah daftar dulu lewat halaman `/register` (otomatis jadi
   `user`), lalu ubah kolom `role` baris tsb menjadi `admin` langsung di
   spreadsheet.

   **Sheet "Settings"** (baris 1 = header, data mulai baris 2):
   | A (type) | B (hargaPlatBesi) | C (hargaProfilBaja) | D (massaJenisPlat) | E (upahMultiplier) | F (assesorisMultiplier) | G (luarJawaMultiplier) | H (lebarBed) |
   |---|---|---|---|---|---|---|---|

   Baris ini akan otomatis terisi begitu admin pertama kali menekan
   "Simpan ke Google Sheet" di halaman kalkulator (baris baru dibuat
   otomatis per `type`). Anda juga boleh mengisinya manual lebih dulu,
   contoh baris untuk `u-ditch`: `u-ditch, 15000, 16000, 7850, 0.7, 0.4, 1.2, 1`

3. Buat **Service Account**:
   - Buka https://console.cloud.google.com/ -> buat/pilih project.
   - Aktifkan **Google Sheets API** (APIs & Services -> Library).
   - Buat Service Account (IAM & Admin -> Service Accounts -> Create).
   - Buat key baru (tab "Keys" -> Add Key -> JSON), unduh file JSON-nya.
4. Dari file JSON tsb, salin `client_email` -> `GOOGLE_SERVICE_ACCOUNT_EMAIL`,
   dan `private_key` -> `GOOGLE_PRIVATE_KEY` di `.env.local` (jaga tanda
   kutip & karakter `\n`).
5. Buka spreadsheet Anda -> tombol **Share** -> tempel email service
   account tsb -> beri akses **Editor**.
6. Salin ID spreadsheet dari URL:
   `https://docs.google.com/spreadsheets/d/ID_SPREADSHEET_INI/edit`
   -> isi ke `GOOGLE_SHEET_ID`.

## 4. Tempat mengganti gambar (logo & background)

- **Logo**: buka `components/Header.tsx`, cari komentar `LOGO`. Taruh file
  logo Anda di folder `public/` (mis. `public/logo.png`), lalu ganti isi
  `<div className="flex h-10 w-10 ...">` dengan:
  ```jsx
  <img src="/logo.png" alt="Logo" className="h-8 w-8 object-contain" />
  ```
- **Background halaman login/register**: taruh foto di `public/auth-bg.jpg`
  (atau nama lain), lalu buka `app/page.tsx` dan `app/register/page.tsx`,
  cari komentar `BACKGROUND FOTO AUTENTIKASI` dan sesuaikan path pada
  `backgroundImage: "url('/auth-bg.jpg')"`.

## 5. Rumus & konstanta yang bisa diubah admin

Semua rumus ada di `lib/calculatorConfigs.ts` (terdokumentasi lengkap,
termasuk 2 asumsi yang saya tandai untuk bagian spesifikasi yang ambigu:
"tebal plat bed" pada Full/Half Slab, dan suku bed pada Sepatu Pancang).

Konstanta yang bisa diubah admin langsung dari UI kalkulator (disimpan ke
sheet "Settings", per jenis cetakan):
- Harga plat besi / harga profil baja (/kg)
- Massa jenis plat (kg/m³)
- Konstanta upah (default bervariasi per tipe: 0.7 atau 0.3 sesuai spesifikasi)
- Konstanta assesoris (0.3 / 0.4 / 0.5 sesuai spesifikasi)
- Faktor luar Jawa (default 1.2)
- Lebar bed (khusus Full/Half Slab)

## 6. Catatan desain

Tema warna: putih dominan + navy (`#0A1554`) sebagai warna utama, aksen
kuning (`#FFC93C`) untuk elemen kecil (tombol utama, badge, garis bawah
judul). Semua halaman responsif (mobile, tablet, desktop) menggunakan
Tailwind CSS grid/flex.

## 7. Deploy

Aplikasi ini siap di-deploy ke Vercel:
```bash
vercel
```
Pastikan menambahkan environment variables yang sama (`JWT_SECRET`,
`GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`)
di dashboard Vercel (Settings -> Environment Variables).
