<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

// Skenario wajib bagian 12 AGENTS.md:
// login & role, otorisasi antar pelapor, transisi status, upload invalid, tiket unik
class ComplaintFlowTest extends TestCase
{
    use RefreshDatabase;

    private function makeReporter(string $email = 'pelapor@demo.test'): User
    {
        return User::create([
            'name' => 'Pelapor', 'email' => $email, 'password' => 'password',
            'role' => 'pelapor', 'is_active' => true,
        ]);
    }

    private function makeOfficer(): User
    {
        return User::create([
            'name' => 'Petugas', 'email' => 'petugas@demo.test', 'password' => 'password',
            'role' => 'petugas', 'is_active' => true,
        ]);
    }

    private function makeAdmin(): User
    {
        return User::create([
            'name' => 'Admin', 'email' => 'admin@demo.test', 'password' => 'password',
            'role' => 'super_admin', 'is_active' => true,
        ]);
    }

    private function makeCategory(): Category
    {
        return Category::create(['name' => 'Jalan Rusak', 'is_active' => true]);
    }

    private function login(User $user): string
    {
        $res = $this->postJson('/api/login', [
            'email' => $user->email, 'password' => 'password',
        ]);
        $res->assertOk();

        return $res->json('token');
    }

    public function test_login_valid_menghasilkan_token_dan_akun_nonaktif_ditolak(): void
    {
        $user = $this->makeReporter();

        // login valid
        $res = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password']);
        $res->assertOk()->assertJsonPath('user.role', 'pelapor');

        // login salah
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'salah'])
            ->assertStatus(422);

        // akun nonaktif ditolak
        $user->update(['is_active' => false]);
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertStatus(403);
    }

    public function test_registrasi_publik_hanya_menjadi_pelapor(): void
    {
        $res = $this->postJson('/api/register', [
            'name' => 'Baru', 'email' => 'baru@demo.test', 'password' => 'password123',
        ]);
        $res->assertCreated()->assertJsonPath('user.role', 'pelapor');
    }

    public function test_pelapor_tidak_bisa_melihat_laporan_orang_lain(): void
    {
        $userA = $this->makeReporter('a@demo.test');
        $userB = $this->makeReporter('b@demo.test');
        $category = $this->makeCategory();

        $complaint = Complaint::create([
            'ticket_number' => 'TKT-20260101-0001',
            'user_id' => $userA->id, 'category_id' => $category->id,
            'title' => 'Aduan A', 'description' => 'Deskripsi', 'location' => 'Lokasi', 'status' => 'menunggu',
        ]);

        $tokenB = $this->login($userB);

        // B mencoba membuka laporan milik A -> 404
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->getJson("/api/pelapor/complaints/{$complaint->id}")
            ->assertNotFound();
    }

    public function test_role_tidak_sesuai_ditolak_middleware(): void
    {
        $reporter = $this->makeReporter();
        $token = $this->login($reporter);

        // pelapor mencoba akses endpoint admin -> 403
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/admin/categories')
            ->assertForbidden();
    }

    public function test_tiket_dibuat_dan_unik_format_benar(): void
    {
        Storage::fake('local');
        $user = $this->makeReporter();
        $category = $this->makeCategory();
        $token = $this->login($user);

        $payload = [
            'title' => 'Jalan rusak',
            'category_id' => $category->id,
            'description' => 'Deskripsi aduan',
            'location' => 'Jl. Contoh',
        ];

        $first = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/pelapor/complaints', $payload);
        $first->assertCreated();

        $second = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/pelapor/complaints', $payload);
        $second->assertCreated();

        $ticket1 = $first->json('complaint.ticket_number');
        $ticket2 = $second->json('complaint.ticket_number');

        // format TKT-YYYYMMDD-XXXX dan tidak ada duplikat
        $this->assertMatchesRegularExpression('/^TKT-\d{8}-\d{4}$/', $ticket1);
        $this->assertNotSame($ticket1, $ticket2);
        $this->assertSame('menunggu', $first->json('complaint.status'));
    }

    public function test_upload_bukti_invalid_ditolak(): void
    {
        Storage::fake('local');
        $user = $this->makeReporter();
        $category = $this->makeCategory();
        $token = $this->login($user);

        $payload = [
            'title' => 'Aduan',
            'category_id' => $category->id,
            'description' => 'Deskripsi',
            'location' => 'Lokasi',
            // tipe file dilarang (exe) -> 422
            'evidences' => [UploadedFile::fake()->create('virus.exe', 100)],
        ];

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/pelapor/complaints', $payload)
            ->assertStatus(422);

        // file > 2MB -> 422
        $payload['evidences'] = [UploadedFile::fake()->create('besar.pdf', 3000)];
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/pelapor/complaints', $payload)
            ->assertStatus(422);
    }

    public function test_transisi_status_valid_dan_invalid(): void
    {
        $reporter = $this->makeReporter();
        $officer = $this->makeOfficer();
        $category = $this->makeCategory();

        $complaint = Complaint::create([
            'ticket_number' => 'TKT-20260101-0002',
            'user_id' => $reporter->id, 'category_id' => $category->id,
            'title' => 'Aduan', 'description' => 'Deskripsi', 'location' => 'Lokasi', 'status' => 'menunggu',
        ]);

        // penugasan aktif ke petugas
        \App\Models\Assignment::create([
            'complaint_id' => $complaint->id, 'officer_id' => $officer->id,
            'assigned_by' => $this->makeAdmin()->id, 'assigned_at' => now(), 'is_active' => true,
        ]);

        $token = $this->login($officer);
        $headers = ['Authorization' => "Bearer {$token}"];

        // menunggu -> diverifikasi (valid)
        $this->withHeaders($headers)->postJson("/api/petugas/complaints/{$complaint->id}/verify", [])
            ->assertOk()
            ->assertJsonPath('complaint.status', 'diverifikasi');

        // diverifikasi -> selesai (INVALID, harus lewat diproses) -> 422
        $this->withHeaders($headers)
            ->patchJson("/api/petugas/complaints/{$complaint->id}/status", ['status' => 'selesai', 'notes' => 'coba lompat'])
            ->assertStatus(422);

        // diverifikasi -> diproses (valid)
        $this->withHeaders($headers)
            ->patchJson("/api/petugas/complaints/{$complaint->id}/status", ['status' => 'diproses'])
            ->assertOk();

        // diproses -> selesai tanpa catatan hasil (wajib) -> 422
        $this->withHeaders($headers)
            ->patchJson("/api/petugas/complaints/{$complaint->id}/status", ['status' => 'selesai'])
            ->assertStatus(422);

        // diproses -> selesai dengan catatan (valid) + riwayat tercatat
        $this->withHeaders($headers)
            ->patchJson("/api/petugas/complaints/{$complaint->id}/status", ['status' => 'selesai', 'notes' => 'Sudah diperbaiki.'])
            ->assertOk()
            ->assertJsonPath('complaint.status', 'selesai');

        $this->assertDatabaseHas('complaint_histories', [
            'complaint_id' => $complaint->id, 'old_status' => 'diproses', 'new_status' => 'selesai',
        ]);

        // selesai tidak bisa diubah lagi -> 422
        $this->withHeaders($headers)
            ->patchJson("/api/petugas/complaints/{$complaint->id}/status", ['status' => 'diproses'])
            ->assertStatus(422);
    }
}
