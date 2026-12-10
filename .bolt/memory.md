# Project memory

## Product intent & audience

- Aplikasi pengaduan (helpdesk ticketing) berbasis web: pelapor mengajukan pengaduan, petugas menangani, admin mengelola; sistem berbasis role (super admin, petugas, pelapor).
- Spesifikasi di AGENTS.md; pengembangan per fase. Fase 1–7 selesai. Berikutnya Fase 8: test otomatis + README.md + docs/PENJELASAN.md.
- Komunikasi dengan pengguna dalam bahasa Indonesia.

## Brand personality & voice

- Belum eksplisit; arah default: profesional, jelas, fungsional (tool pelayanan publik).

## Visual design & UX direction

- Frontend React di root (Vite + React + Tailwind + lucide-react + recharts); backend Laravel di `backend/`.
- Dashboard shell per role (sidebar responsif + navbar + logout): `src/layouts/DashboardShell.tsx`. Sidebar admin: dashboard, penugasan, daftar pengaduan, statistik, log aktivitas; petugas: dashboard, "Pengaduan Saya", detail; pelapor: dashboard + pengaduan.
- Dashboard admin: kartu ringkasan, grafik tren 6 bulan (recharts), distribusi per kategori, 5 aktivitas terbaru. Dashboard pelapor & petugas: kartu ringkasan per status + daftar terbaru.
- Halaman Statistik: filter rentang tanggal, donut per status, tren bulanan (garis), batang per petugas, per kategori, rata-rata waktu penyelesaian.
- Pola list: tabel dengan pencarian, filter (status/kategori/petugas/tanggal), paginasi bernomor. Detail pengaduan: ringkasan, unduh bukti via endpoint terlindungi, timeline riwayat, aksi kontekstual per role.
- Halaman Profil untuk ketiga role (ubah nama, no. HP, ganti password; email tetap).
- Komponen UI reusable di `src/components/ui.tsx`; hook `useApiList`. Mengikuti arahan desain global dari `.bolt/prompt` (tidak diulang).

## Decisions, constraints & rationale

- Fase 1–4 (ringkas): skeleton Laravel di `backend/` (8 migration, model+relasi, middleware `role`, seeder); auth Sanctum + rate-limit login + registrasi publik pelapor saja; CRUD kategori & petugas dengan policy + log aktivitas; pengaduan pelapor (upload ≤5 bukti jpg/png/pdf ≤2MB, tiket `TKT-YYYYMMDD-XXXX`, riwayat+log satu transaksi).
- Fase 5: penugasan admin + alur petugas. "Satu penugasan aktif" ditegakkan di transaksi backend (bukan constraint DB). Alur status: menunggu → diverifikasi → diproses → selesai, atau menunggu → ditolak; selesai wajib hasil, tolak wajib alasan, transisi invalid → 422. Petugas hanya melihat pengaduan dengan penugasan aktif.
- Fase 6: controller Admin (Dashboard, Statistics, Complaint, ActivityLog), ProfileController, halaman `src/pages/admin/*`, `src/pages/ProfilePage.tsx`. Agregasi statistik dihitung di database (GROUP BY). Log aktivitas baca-saja. `recharts` satu-satunya dependensi baru.
- Fase 7 (selesai, Docker/deploy): `backend/Dockerfile` + `docker-entrypoint.sh` (PHP-FPM 8.2, tunggu MySQL, migrasi otomatis); root `Dockerfile` + `nginx.conf` (build Vite, SPA fallback); `docker-compose.yml` 4 layanan (mysql, backend, frontend, proxy Caddy) dengan volume `mysql_data` dan `private_storage` (berkas bukti persisten); `Caddyfile` HTTPS otomatis, `/api` → backend, sisanya → frontend; `DEPLOY.md` + `.env.example` (VPS → Docker → clone → .env → DNS → compose up → seed).
- API base URL frontend di Docker memakai relatif `/api` (diset di Dockerfile); default production juga `/api`.
- PHP tidak tersedia di preview → verifikasi hanya via build/typecheck frontend; uji end-to-end saat backend berjalan via Docker (fase 7).
- Build frontend harus lolos setiap perubahan; import via alias `@/` (per `.bolt/prompt`). Peringatan ukuran chunk karena recharts dianggap wajar.

## Open questions & assumptions

- Asumsi monorepo (frontend root, `backend/` Laravel) — konfirmasi jika berbeda.
- Setup Docker fase 7 belum diuji end-to-end; perlu verifikasi `docker compose up` di lingkungan nyata.
- Alur backend (upload, penugasan, transisi status, statistik) belum diuji end-to-end; baru diverifikasi via build/typecheck frontend.
- Detail skema tabel diinferensi dari migration; belum dikonfirmasi eksplisit.