# Rancang Bangun Platform Digital Berbasis Mobile untuk Tata Kelola Pemerintahan Desa di Kecamatan Bluto

**DesaDigital** adalah platform layanan pemerintahan desa dengan antarmuka web responsif untuk ponsel dan desktop, berbasis **React.js + Express.js + MySQL**. Fokus layanan warga meliputi E-Surat, Emergensi, E-Complain, dan Informasi E-Pajak; aparatur mengelola pengajuan E-Surat, laporan Emergensi, dan E-Complain.

---

## 1. Teknologi yang Digunakan

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts.
- **Backend:** Node.js, Express.js, `mysql2/promise`, JWT (`HttpOnly` Cookie), `bcrypt`, `dotenv`, CORS, Helmet, `express-rate-limit`, Multer, Zod.
- **Database:** MySQL 8.0+ (InnoDB, `utf8mb4`, relasional dengan foreign key & index).

## 2. Struktur Direktori

```
desadigital/
├── frontend/                  # Aplikasi React.js (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── components/        # Komponen UI reusable (Modal native <dialog>, Tabel, Pagination, Badge)
│   │   ├── contexts/          # AuthContext & ToastContext
│   │   ├── layouts/           # PublicLayout, UserLayout, AdminLayout
│   │   ├── pages/
│   │   │   ├── public/        # Beranda, Profil Desa, Berita, Edukasi, Market, Demografi, Keuangan, Kontak
│   │   │   ├── auth/          # Login satu pintu & Registrasi Warga
│   │   │   ├── user/          # Dashboard Warga, E-Surat, Emergency, E-Complain, Market, E-Pajak, Profil, Riwayat
│   │   │   ├── admin/         # Dashboard Admin & 11 modul manajemen desa
│   │   │   └── errors/        # Halaman 404
│   │   ├── routes/            # ProtectedRoute, UserRoute, AdminRoute, GuestOnlyRoute
│   │   ├── services/          # Konfigurasi Axios terpusat (withCredentials: true)
│   │   └── utils/             # Helper format tanggal, Rupiah, badge, WhatsApp
├── backend/                   # REST API Express.js (MVC modular)
│   ├── src/
│   │   ├── config/            # Validasi environment & pool koneksi MySQL
│   │   ├── controllers/       # Handler logika bisnis & query MySQL
│   │   ├── middlewares/       # Autentikasi JWT cookie, RBAC role, rate limiter, Multer upload, error handler
│   │   ├── routes/            # Definisi endpoint /api/*
│   │   ├── scripts/           # Seeder aman admin (`seedAdmin.js`) & data demo (`seedDemo.js`)
│   │   ├── utils/             # API response helper, audit logger, slugify
│   │   ├── validators/        # Skema validasi Zod
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/               # Penyimpanan file (dipisah antara `public/` dan `private/`)
│   └── .env.example
├── database/
│   ├── desadigital.sql        # Skema SQL lengkap 14 tabel + seed awal
│   └── README.md
├── docs/
│   └── API_DOCUMENTATION.md   # Daftar lengkap endpoint API
└── package.json               # Script bantu workspace
```

## 3. Persyaratan Instalasi

- **Node.js** v18+ (disarankan v20+ / v22+ / v24+)
- **MySQL** 8.0+ (atau MariaDB yang kompatibel)
- **npm** v9+

## 4. Cara Membuat & Mengimpor Database MySQL

1. Jalankan layanan MySQL pada laptop Anda (misalnya melalui Laragon, XAMPP, atau MySQL Service).
2. Impor file SQL `database/desadigital.sql` menggunakan MySQL CLI, phpMyAdmin, atau MySQL Workbench:

```bash
mysql -u root -p < database/desadigital.sql
```

*(Jika MySQL lokal tanpa password root, hapus `-p`).*

Perintah ini membuat database `desadigital`, tabel beserta relasinya, 16 jenis layanan E-Surat, profil desa placeholder, dan data demo. Data market, demografi, keuangan, serta konten lama masih tersedia pada skema untuk kompatibilitas, tetapi tidak ditampilkan pada antarmuka layanan saat ini.

## 5. Konfigurasi Environment

### Backend (`backend/.env`)
Salin `backend/.env.example` menjadi `backend/.env` lalu sesuaikan nilai koneksi MySQL dan secret JWT Anda:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=desadigital

JWT_SECRET=isi_dengan_string_acak_minimal_32_karakter
JWT_EXPIRES_IN=1d
```

### Frontend (`frontend/.env`)
Salin `frontend/.env.example` menjadi `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_ASSET_URL=http://localhost:5000
```

## 6. Instalasi Dependency & Pembuatan Akun Admin

1. Install seluruh dependency backend & frontend dari root folder:
```bash
npm run install:all
```

2. Buat akun **Admin / Aparat Desa** pertama melalui script interaktif aman (password di-hash dengan `bcrypt` dan tidak ditanam di source code):
```bash
npm run seed:admin
```
Ikuti petunjuk pada terminal untuk memasukkan NIK 16 digit, nama lengkap, nomor HP, alamat, dan password admin.

3. (Opsional) Generate aset visual publik & data simulasi produk UMKM:
```bash
npm run seed:demo
```

## 7. Cara Menjalankan Aplikasi

Jalankan **Backend** dan **Frontend** pada dua terminal terpisah dari root folder:

- **Terminal 1 (Backend Express.js di port 5000):**
```bash
npm run dev:backend
```

- **Terminal 2 (Frontend React + Vite di port 5173):**
```bash
npm run dev:frontend
```

Buka browser dan akses: **http://localhost:5173**

## 8. Cara Pengujian Login User & Admin

1. **Registrasi Warga:** Buka `/register`, masukkan NIK 16 digit yang valid dan unik, nama lengkap, nomor HP/WA aktif, alamat, dan password. Setelah akun dibuat, warga harus login melalui `/login` untuk membuka layanan.
2. **Login Satu Pintu (`/login`):**
   - Tidak ada pilihan role di halaman login. Role dibaca langsung dari database MySQL saat login.
   - Login dengan NIK warga -> otomatis diarahkan ke `/user/dashboard`.
   - Login dengan NIK admin (yang dibuat via `seed:admin`) -> otomatis diarahkan ke `/admin/dashboard`.
3. **Proteksi Role:**
   - Akun `user` yang mencoba mengakses `/admin/dashboard` atau endpoint `/api/admin/*` akan ditolak (redirect / HTTP 403).
   - Akun `admin` diarahkan ke panel admin.
   - Refresh halaman mempertahankan sesi melalui endpoint `GET /api/auth/me` berbasis HttpOnly cookie.

## 9. Daftar Endpoint API

Lihat dokumentasi endpoint pada [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md). Endpoint yang tersedia mengikuti route yang dipasang di `backend/src/app.js`.

## 10. Catatan Keterbatasan & Integrasi Lanjutan

- **E-Pajak:** Sesuai SOP, fitur E-Pajak berstatus **Belum Aktif / Dalam Pengembangan**, tidak memblokir layanan warga, dan tidak memproses transaksi pembayaran pajak.
- **Template E-Surat:** Pembuatan PDF otomatis menunggu contoh format surat resmi dari desa. Aparatur saat ini masih mengunggah dokumen hasil secara manual.
- **Tanda tangan elektronik:** Belum diaktifkan karena desa belum menggunakan tanda tangan digital.
- **Pelaporan:** Dashboard menyediakan filter tanggal, grafik status, ekspor CSV yang dapat dibuka di Excel, dan cetak/simpan PDF melalui dialog browser.
- **Penyimpanan berkas:** Metadata pengajuan tersimpan di MySQL; lampiran dan dokumen tersimpan pada folder server. Backup dan penyimpanan cloud perlu disiapkan pada tahap deployment.
- **Verifikasi NIK Dukcapil & OTP WhatsApp:** Registrasi menggunakan validasi format 16 digit NIK dan input nomor HP aktif sesuai SOP, namun verifikasi eksternal ke API Dukcapil dan pengiriman OTP WhatsApp belum diintegrasikan.
- **Market UMKM:** Pembelian dilakukan melalui kontak langsung penjual (WhatsApp) tanpa payment gateway fiktif.
- **Data Simulasi:** Data demografi, APBDes, berita awal, dan produk simulasi bersifat contoh untuk demonstrasi hingga diperbarui aparat desa melalui Panel Admin.

