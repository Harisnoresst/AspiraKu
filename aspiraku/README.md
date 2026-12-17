# Sistem Pengaduan Masyarakat (Aspiraku)

Platform pelaporan keluhan masyarakat: pelapor mengajukan pengaduan (dengan bukti), petugas menanganinya, super admin mengelola kategori, petugas, penugasan, statistik, dan log aktivitas.

Proyek Tugas Besar Pemrograman Web, Kelompok 2.

## Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + React Router + Axios + Recharts + Lucide
- **Backend**: Laravel 11 + Sanctum (token API) + Eloquent ORM + FormRequest, PHP 8.4
- **Database**: MySQL 8
- **Deploy**: Docker Compose (mysql, backend PHP-FPM, frontend Nginx, proxy Caddy)

## Role & hak akses

| Role | Hak akses |
|---|---|
| `pelapor` | Registrasi publik. Buat pengaduan, upload bukti, lihat HANYA laporannya, riwayat, tindak lanjut, profil. |
| `petugas` | Dibuat admin. Lihat HANYA pengaduan yang ditugaskan aktif; verifikasi, tindak lanjut, ubah status. |
| `super_admin` | Dibuat via seeder. Kelola kategori, petugas, penugasan; lihat semua pengaduan, statistik, activity log. |

## Alur pengaduan

```
menunggu ──▶ diverifikasi ──▶ diproses ──▶ selesai (wajib catatan hasil)
    │
    └──▶ ditolak (wajib alasan)
```

- Nomor tiket otomatis: `TKT-YYYYMMDD-XXXX`.
- Satu pengaduan = satu penugasan aktif; ganti petugas mengakhiri penugasan lama (riwayat tetap).
- Setiap perubahan status menulis `complaint_histories` + `activity_logs` dalam **satu DB transaction**.
- Bukti: maks 5 file, tiap file jpg/jpeg/png/pdf maks 2 MB, disimpan di disk privat; akses hanya via endpoint ber-policy.

---

## Cara 1: Jalankan dengan Docker (paling mudah)

Tidak perlu install PHP, Node, atau MySQL. Cukup Docker.

### Prasyarat

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows: aktifkan WSL 2).
- Port **80** di komputer tidak sedang dipakai aplikasi lain.
- Ruang disk kosong minimal 10 GB.

### Langkah

**1. Clone proyek**

```bash
git clone <url-repo>
cd <nama-folder>
```

**2. Buat file `.env` di folder root** (sejajar dengan `docker-compose.yml`, **bukan** di dalam `backend/`):

```bash
cp .env.example .env
```

Windows PowerShell: `Copy-Item .env.example .env`

**3. Isi `APP_KEY` dan `DB_PASSWORD` di `.env`**

Buat `APP_KEY`:

```powershell
# Windows PowerShell
"base64:" + [Convert]::ToBase64String((1..32 | % { Get-Random -Maximum 256 }))
```

```bash
# Linux / Mac / Git Bash
echo "base64:$(openssl rand -base64 32)"
```

Tempel hasilnya ke `APP_KEY=` di `.env`, lalu isi `DB_PASSWORD` dengan password bebas (hindari karakter `$`, `#`, spasi, dan tanda kutip).

**4. Build dan jalankan**

```bash
docker compose up -d --build
```

Build pertama bisa 5-10 menit karena mengunduh image dan mengompilasi ekstensi PHP.

**5. Isi data dummy** (tabel dibuat otomatis saat backend start, jadi cukup seed):

```bash
docker compose exec backend php artisan db:seed --force
```

**6. Buka** `http://localhost`

### Perintah berguna

```bash
docker compose ps                    # status container
docker compose logs -f backend       # log backend
docker compose logs proxy --tail 30  # log proxy (cek error 502)
docker compose down                  # hentikan (data DB tetap)
docker compose down -v               # hentikan + HAPUS data DB
docker compose build backend && docker compose up -d   # setelah mengubah kode backend
docker compose build frontend && docker compose up -d  # setelah mengubah kode frontend
```

### Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| `DB_PASSWORD wajib diisi` / `APP_KEY wajib diisi` | `.env` belum ada di root atau variabelnya kosong. |
| Login error 502 | Backend belum siap. Cek `docker compose logs backend`; tunggu sampai tidak ada lagi tulisan "Menunggu database...". |
| Port 80 sudah dipakai | Hentikan aplikasi yang memakai port 80 (IIS, Apache, XAMPP, Skype), lalu `docker compose up -d`. |
| Backend terus "Menunggu database..." setelah mengubah `DB_*` di `.env` | MySQL hanya membaca kredensial saat volume pertama dibuat. Jalankan `docker compose down -v` lalu `docker compose up -d`. |
| Seeder error "Duplicate entry" | Data sudah pernah di-seed. Reset: `docker compose exec backend php artisan migrate:fresh --seed --force`. |
| `Read-only file system` / `input/output error` saat build | Penyimpanan Docker Desktop bermasalah. Restart Docker Desktop, pastikan disk tidak penuh. |

---

## Cara 2: Jalankan lewat terminal (untuk development)

Butuh **PHP 8.4+**, Composer, Node.js 20+, dan MySQL 8 lokal.

### Backend

1. Buat database kosong, misalnya `db_pengaduan_masyarakat`.
2. Siapkan environment:

```bash
cd backend
cp .env.example .env
```

   Isi `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` di `backend/.env`, dan pastikan `FRONTEND_URL=http://localhost:5173`.

3. Install dan jalankan:

```bash
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve          # http://localhost:8000
```

### Frontend

Di terminal lain, dari folder root:

```bash
npm install
npm run dev                # http://localhost:5173
```

Biarkan `VITE_API_URL` kosong, otomatis memakai `http://localhost:8000/api`.

> `backend/.env` hanya untuk mode terminal. Docker memakai `.env` di root.

---

## Akun demo (data dummy, dari seeder)

| Peran | Email | Password |
|---|---|---|
| Super Admin | admin@demo.test | password |
| Petugas | petugas1@demo.test | password |
| Petugas | petugas2@demo.test | password |
| Pelapor | pelapor1@demo.test | password |
| Pelapor | pelapor2@demo.test | password |

Semua data seeder adalah dummy, tidak ada data pribadi nyata.

## Menjalankan test

```bash
cd backend
composer install
php artisan test        # atau vendor/bin/phpunit
```

Mencakup: login & role, registrasi hanya pelapor, pelapor tidak bisa melihat laporan orang lain, transisi status valid/invalid (termasuk wajib catatan selesai/ditolak), upload bukti invalid ditolak, keunikan & format nomor tiket.

## ERD (ringkas, 8 tabel)

```
users ──< complaints >── categories
              │
              ├──< complaint_evidences
              ├──< assignments >── users (officer, assigned_by)
              ├──< complaint_histories >── users
              └──< follow_ups >── users

users ──< activity_logs
```

- `users` (id, name, email unique, password, role ENUM pelapor/petugas/super_admin, phone, is_active)
- `categories` (id, name, description, is_active)
- `complaints` (id, ticket_number unique, user_id→users, category_id→categories, title, description, location, status ENUM)
- `complaint_evidences` (id, complaint_id→complaints, file_name, file_path, file_type, uploaded_at)
- `assignments` (id, complaint_id→complaints, officer_id→users, assigned_by→users, assigned_at, ended_at NULL, is_active, notes NULL)
- `complaint_histories` (id, complaint_id→complaints, user_id→users, old_status NULL, new_status, notes NULL, created_at)
- `follow_ups` (id, complaint_id→complaints, user_id→users, description)
- `activity_logs` (id, user_id NULL→users, activity, description, created_at, append-only)

## Use case (ringkas)

- **Pelapor**: register, login, buat pengaduan (+bukti), lihat daftar/detail/riwayat/tindak lanjut miliknya, ubah profil.
- **Petugas**: login, lihat pengaduan yang ditugaskan, verifikasi, tambah tindak lanjut, ubah status (alur valid), lihat riwayat.
- **Super Admin**: kelola kategori & petugas, tugaskan/ganti petugas, lihat semua pengaduan, statistik, log aktivitas.

## Keamanan (ringkas)

Password bcrypt · validasi FormRequest semua endpoint tulis · middleware `role` + pengecekan kepemilikan di server · query hanya Eloquent (parameterized) · rahasia hanya di `.env` (tidak di-commit) · upload divalidasi (tipe, ukuran, jumlah) · rate-limit login · CORS dibatasi domain frontend · `APP_DEBUG=false` di produksi.