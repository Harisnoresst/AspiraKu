<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Assignment;
use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintEvidence;
use App\Models\ComplaintHistory;
use App\Models\FollowUp;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    // Transisi status valid: menunggu->diverifikasi->diproses->selesai, menunggu->ditolak
    private array $validFlow = [
        'menunggu' => ['diverifikasi', 'ditolak'],
        'diverifikasi' => ['diproses'],
        'diproses' => ['selesai'],
    ];

    public function run(): void
    {
        // --- Akun (semua dummy, password sama: password) ---
        $admin = User::create([
            'name' => 'Super Admin', 'email' => 'admin@demo.test',
            'password' => Hash::make('password'), 'role' => 'super_admin', 'phone' => '081000000001',
        ]);
        $officer1 = User::create([
            'name' => 'Petugas Satu', 'email' => 'petugas1@demo.test',
            'password' => Hash::make('password'), 'role' => 'petugas', 'phone' => '081000000002',
        ]);
        $officer2 = User::create([
            'name' => 'Petugas Dua', 'email' => 'petugas2@demo.test',
            'password' => Hash::make('password'), 'role' => 'petugas', 'phone' => '081000000003',
        ]);
        $reporter1 = User::create([
            'name' => 'Pelapor Satu', 'email' => 'pelapor1@demo.test',
            'password' => Hash::make('password'), 'role' => 'pelapor', 'phone' => '081000000004',
        ]);
        $reporter2 = User::create([
            'name' => 'Pelapor Dua', 'email' => 'pelapor2@demo.test',
            'password' => Hash::make('password'), 'role' => 'pelapor', 'phone' => '081000000005',
        ]);

        // --- Kategori ---
        $categories = collect([
            ['Infrastruktur Jalan', 'Jalan rusak, lubang, trotoar'],
            ['Kebersihan & Sampah', 'Pengangkutan sampah, TPA, kebersihan lingkungan'],
            ['Penerangan Jalan', 'Lampu jalan mati atau rusak'],
            ['Drainase & Banjir', 'Saluran air tersumbat, genangan'],
            ['Fasilitas Umum', 'Taman, jembatan, ruang publik'],
        ])->map(fn (array $c) => Category::create([
            'name' => $c[0], 'description' => $c[1], 'is_active' => true,
        ]));

        // --- Pengaduan dummy (10) ---
        $titles = collect([
            'Jalan rayo berlubang di depan pasar', 'Sampah tidak diangkat seminggu',
            'Lampu jalan mati total', 'Got tersumbat menyebabkan genangan',
            'Taman kota rusak dan terbengkalai', 'Jalan akses sekolah rusak parah',
            'Tumpukan sampah di tepi sungai', 'Lampu penerangan jalan berkedip',
            'Saluran drainase jalan utama tersumbat', 'Jembatan penyeberangan berkarat',
        ]);

        $complaints = $titles->map(function (string $title, int $i) use ($categories, $reporter1, $reporter2) {
            $status = ['menunggu', 'diverifikasi', 'diproses', 'selesai', 'ditolak'][$i % 5];

            return Complaint::create([
                'ticket_number' => $this->makeTicket($i),
                'user_id' => $i % 2 === 0 ? $reporter1->id : $reporter2->id,
                'category_id' => $categories[$i % 5]->id,
                'title' => $title,
                'description' => "Deskripsi dummy untuk pengaduan: $title. Mohon ditindaklanjuti.",
                'location' => 'Jl. Contoh No. ' . ($i + 1) . ', Kec. Dummy',
                'status' => $status,
            ]);
        });

        // --- Tindak lanjut + riwayat + penugasan untuk yang sudah masuk proses ---
        $complaints->each(function (Complaint $c, int $i) use ($admin, $officer1, $officer2) {
            if (in_array($c->status, ['menunggu', 'ditolak'])) {
                return;
            }

            $officer = $i % 2 === 0 ? $officer1 : $officer2;
            Assignment::create([
                'complaint_id' => $c->id, 'officer_id' => $officer->id, 'assigned_by' => $admin->id,
                'is_active' => true, 'notes' => 'Segera ditindaklanjuti (dummy).',
            ]);

            FollowUp::create([
                'complaint_id' => $c->id, 'user_id' => $officer->id,
                'description' => 'Tim telah melakukan pemeriksaan lokasi (dummy).',
            ]);

            // riwayat sesuai alur: menunggu -> diverifikasi -> diproses -> (selesai)
            $flow = ['menunggu', 'diverifikasi', 'diproses', $c->status];
            $old = null;
            foreach ($flow as $new) {
                if ($new === 'menunggu') {
                    $old = 'menunggu';
                    continue;
                }
                if (in_array($new, $this->validFlow[$old] ?? [])) {
                    ComplaintHistory::create([
                        'complaint_id' => $c->id, 'user_id' => $officer->id,
                        'old_status' => $old, 'new_status' => $new,
                        'notes' => 'Perubahan status (dummy).',
                    ]);
                    $old = $new;
                }
            }
        });

        // --- Bukti dummy (tanpa file fisik) ---
        $complaints->take(4)->each(function (Complaint $c, int $i) {
            ComplaintEvidence::create([
                'complaint_id' => $c->id,
                'file_name' => "bukti-dummy-$i.jpg",
                'file_path' => 'evidences/' . uniqid() . '.jpg',
                'file_type' => 'image/jpeg',
                'uploaded_at' => now(),
            ]);
        });

        // --- Log aktivitas awal ---
        ActivityLog::create([
            'user_id' => $admin->id,
            'activity' => 'seed',
            'description' => 'Seeder dijalankan, data awal dibuat.',
        ]);
    }

    private function makeTicket(int $seq): string
    {
        // format: TKT-YYYYMMDD-XXXX
        return 'TKT-' . now()->format('Ymd') . '-' . str_pad((string) ($seq + 1), 4, '0', STR_PAD_LEFT);
    }
}