# Dokumentasi REST API DesaDigital

Base URL lokal: `http://localhost:5000/api`
Autentikasi menggunakan **JWT dalam HttpOnly Cookie** (`desadigital_token`), sehingga permintaan dari frontend harus menyertakan `withCredentials: true`.

---

## 1. Authentication (`/api/auth`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Publik | Registrasi akun warga baru (`role` otomatis `user`, NIK 16 digit unik, password bcrypt). |
| `POST` | `/api/auth/login` | Publik | Login satu pintu untuk `user` dan `admin` menggunakan NIK + Password. Role dibaca dari MySQL. |
| `GET` | `/api/auth/me` | Login | Mengambil identitas akun yang sedang aktif dari sesi cookie. |
| `POST` | `/api/auth/logout` | Publik | Menghapus cookie sesi autentikasi. |

## 2. Profil & Manajemen Warga (`/api/users` & `/api/admin/users`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/profile` | Login | Melihat profil akun yang sedang login. |
| `PUT` | `/api/users/profile` | Login | Mengubah nama, nomor HP, dan alamat sendiri (NIK & role terkunci). |
| `PUT` | `/api/users/change-password` | Login | Mengubah password akun sendiri. |
| `GET` | `/api/users` | Admin | Daftar seluruh akun (pencarian, filter status, pagination). |
| `GET` | `/api/admin/users` | Admin | Alias daftar akun warga untuk panel admin. |
| `PUT` | `/api/admin/users/:id` | Admin | Mengubah data warga yang diizinkan (tanpa mengubah role). |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Mengaktifkan atau menonaktifkan akun warga (`active` / `inactive`). |

## 3. E-Surat (`/api/surat` & `/api/admin/surat`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/surat/types` | Publik / Login | Daftar 16 jenis surat SOP beserta persyaratan dan skema form dinamis. |
| `GET` | `/api/surat` | User / Admin | Riwayat pengajuan surat milik pengguna yang sedang login. |
| `POST` | `/api/surat` | User / Admin | Mengirim pengajuan surat baru (`multipart/form-data`, lampiran opsional) dengan pilihan urgensi `Secepatnya`, `Besok`, `Dalam 3 hari`, atau `Tidak mendesak`. |
| `GET` | `/api/surat/:id` | Pemilik / Admin | Detail pengajuan surat (pemeriksaan kepemilikan di backend). |
| `PUT` | `/api/surat/:id` | Pemilik | Memperbarui pengajuan saat status `Diajukan` atau `Perlu Perbaikan`, termasuk pilihan urgensi. |
| `GET` | `/api/surat/:id/files/:kind` | Pemilik / Admin | Unduh file privat (`lampiran` atau `document` hasil resmi). |
| `GET` | `/api/admin/surat` | Admin | Daftar seluruh pengajuan surat dengan filter status, jenis, & pencarian. |
| `PATCH` | `/api/admin/surat/:id/status` | Admin | Memperbarui status pengajuan & catatan admin (tercatat di `audit_logs`). |
| `POST` | `/api/admin/surat/:id/document` | Admin | Mengunggah dokumen hasil resmi (`PDF`/`JPG`/`PNG`) dan menandai selesai. |

## 4. Emergency (`/api/emergency` & `/api/admin/emergency`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/emergency` | User / Admin | Daftar laporan emergency milik sendiri. |
| `POST` | `/api/emergency` | User / Admin | Mengirim laporan darurat baru (`multipart/form-data`, foto opsional). |
| `GET` | `/api/emergency/:id` | Pemilik / Admin | Detail laporan emergency. |
| `GET` | `/api/emergency/:id/foto` | Pemilik / Admin | Mengambil foto privat laporan emergency. |
| `GET` | `/api/admin/emergency` | Admin | Daftar seluruh laporan emergency dengan filter & pencarian. |
| `PATCH` | `/api/admin/emergency/:id/status` | Admin | Memperbarui status (`Baru`, `Diproses`, `Selesai`) & catatan tindak lanjut. |

## 5. E-Complain (`/api/complaints` & `/api/admin/complaints`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/complaints` | User / Admin | Daftar pengaduan milik sendiri. |
| `POST` | `/api/complaints` | User / Admin | Mengirim pengaduan baru. |
| `GET` | `/api/complaints/:id` | Pemilik / Admin | Detail pengaduan. |
| `GET` | `/api/admin/complaints` | Admin | Daftar seluruh pengaduan beserta identitas pengirim untuk aparat. |
| `PATCH` | `/api/admin/complaints/:id/status` | Admin | Memperbarui status (`Baru`, `Sedang Diproses`, `Selesai`, `Ditolak`) & tanggapan. |

## 6. Notifikasi (`/api/notifications`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications?limit=12` | User / Admin | Mengambil notifikasi milik akun yang login dan jumlah yang belum dibaca. |
| `PATCH` | `/api/notifications/:id/read` | Pemilik notifikasi | Menandai satu notifikasi sebagai sudah dibaca. |
| `PATCH` | `/api/notifications/read-all` | User / Admin | Menandai seluruh notifikasi akun sebagai sudah dibaca. |

Notifikasi admin dibuat saat warga mengirim E-Surat, Emergensi, atau E-Complain, termasuk saat warga mengirim perbaikan E-Surat. Warga menerima notifikasi berisi alasan ketika pengajuannya diminta untuk diperbaiki. UI memeriksa notifikasi baru secara berkala saat pengguna sedang masuk.

## 7. Market UMKM (`/api/products` & `/api/admin/products`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products/categories` | Publik | Daftar kategori SOP (`Buku`, `Dapur`, `Elektronik`, `Fashion`). |
| `GET` | `/api/products` | Publik | Daftar produk berstatus `published` dengan filter kategori, pencarian, & pagination. |
| `GET` | `/api/products/my` | Login | Daftar produk yang dimiliki pengguna yang sedang login. |
| `POST` | `/api/products` | Login | Menambah produk baru (warga -> `pending` moderasi, admin -> `published`). |
| `PUT` | `/api/products/:id` | Pemilik / Admin | Memperbarui data/foto produk. |
| `DELETE` | `/api/products/:id` | Pemilik / Admin | Menghapus produk. |
| `GET` | `/api/admin/products` | Admin | Daftar seluruh produk termasuk yang menunggu moderasi. |
| `PATCH` | `/api/admin/products/:id/status` | Admin | Moderasi status publikasi produk (`published`, `rejected`, `archived`, `pending`). |

## 8. Berita, Pengumuman & Edukasi (`/api/posts` & `/api/admin/posts`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Publik | Daftar berita, pengumuman, dan edukasi berstatus `published`. |
| `GET` | `/api/posts/:slug` | Publik | Detail artikel berdasarkan `slug`. |
| `GET` | `/api/admin/posts` | Admin | Daftar seluruh konten (termasuk `draft`). |
| `POST` | `/api/admin/posts` | Admin | Membuat berita/pengumuman/edukasi baru (`multipart/form-data`). |
| `PUT` | `/api/admin/posts/:id` | Admin | Memperbarui konten. |
| `DELETE` | `/api/admin/posts/:id` | Admin | Menghapus konten. |

## 9. Demografi, Keuangan, Profil Desa & Dashboard
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/demografi` | Publik | Statistik demografi agregat berdasarkan tahun & kategori. |
| `GET/POST/PUT/DELETE` | `/api/admin/demografi` | Admin | CRUD indikator demografi desa. |
| `GET` | `/api/keuangan` | Publik | Data APBDesa terpublikasi & ringkasan anggaran vs realisasi. |
| `GET/POST/PUT/DELETE` | `/api/admin/keuangan` | Admin | CRUD pos anggaran & realisasi APBDesa. |
| `GET` | `/api/profil-desa` | Publik | Profil lengkap desa beserta daftar perangkat desa & galeri terpublikasi. |
| `PUT` | `/api/admin/profil-desa` | Admin | Memperbarui profil desa, perangkat desa, logo, dan banner. |
| `GET` | `/api/gallery` | Publik | Daftar foto galeri desa. |
| `POST/DELETE` | `/api/admin/gallery` | Admin | Menambah/menghapus foto galeri desa. |
| `GET` | `/api/user/dashboard` | User / Admin | Ringkasan statistik layanan pribadi & pengumuman desa. |
| `GET` | `/api/admin/dashboard` | Admin | Statistik global desa, grafik layanan, daftar terbaru, & `audit_logs`. |

