<?php

namespace App\Http\Controllers\Petugas;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Complaint;
use App\Models\ComplaintHistory;
use App\Models\FollowUp;
use App\Models\Assignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ComplaintController extends Controller
{
    // Petugas HANYA melihat pengaduan yang ditugaskan aktif ke dirinya (aturan 3)
    public function index(Request $request): JsonResponse
    {
        $query = Complaint::where('user_id', '!=', $request->user()->id)
            ->assignedTo($request->user()->id)
            ->with(['category:id,name', 'user:id,name'])
            ->when($request->filled('search'), fn ($q) => $q->where(function ($q) use ($request) {
                $s = $request->string('search');
                $q->where('title', 'like', "%{$s}%")
                    ->orWhere('ticket_number', 'like', "%{$s}%")
                    ->orWhere('description', 'like', "%{$s}%");
            }))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('category_id'), fn ($q) => $q->where('category_id', $request->input('category_id')))
            ->when($request->filled('date_from'), fn ($q) => $q->whereDate('created_at', '>=', $request->input('date_from')))
            ->when($request->filled('date_to'), fn ($q) => $q->whereDate('created_at', '<=', $request->input('date_to')))
            ->latest();

        return response()->json(
            $query->paginate((int) $request->query('per_page', '10'))
        );
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $complaint = Complaint::with('category:id,name', 'user:id,name', 'evidences:id,complaint_id,file_name,file_type,uploaded_at')
            ->findOrFail($id);

        // 404 jika bukan pengaduan yang ditugaskan aktif ke petugas ini
        if (! $this->isActiveAssignment($complaint->id, $request->user()->id)) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        return response()->json(['complaint' => $complaint]);
    }

    // Petugas memverifikasi: menunggu -> diverifikasi
    public function verify(Request $request, int $id): JsonResponse
    {
        $request->validate(['notes' => ['nullable', 'string', 'max:1000']]);

        return $this->changeStatus($request, $id, 'diverifikasi');
    }

    // Tindak lanjut (catatan kerja) — tidak mengubah status
    public function storeFollowUp(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['description' => ['required', 'string', 'max:2000']]);

        $complaint = Complaint::findOrFail($id);
        if (! $this->isActiveAssignment($complaint->id, $request->user()->id)) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        $followUp = FollowUp::create([
            'complaint_id' => $complaint->id,
            'user_id' => $request->user()->id,
            'description' => $data['description'],
        ]);

        return response()->json(['follow_up' => $followUp->load('user:id,name')], 201);
    }

    // Ubah status sesuai alur valid (aturan 5.4); transisi invalid -> 422
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:diverifikasi,diproses,selesai,ditolak'],
            // selesai wajib hasil penyelesaian, ditolak wajib alasan
            'notes' => ['required_if:status,selesai,ditolak', 'nullable', 'string', 'max:1000'],
        ]);

        return $this->changeStatus($request, $id, $data['status'], $data['notes'] ?? null);
    }

    private function changeStatus(Request $request, int $id, string $newStatus, ?string $notes = null): JsonResponse
    {
        $allowed = [
            'menunggu' => ['diverifikasi', 'ditolak'],
            'diverifikasi' => ['diproses'],
            'diproses' => ['selesai'],
            'selesai' => [],
            'ditolak' => [],
        ];

        // semua perubahan status + history + log dalam SATU transaction (aturan 5.5)
        $complaint = DB::transaction(function () use ($request, $id, $newStatus, $notes, $allowed) {
            $complaint = Complaint::whereKey($id)->lockForUpdate()->firstOrFail();

            if (! $this->isActiveAssignment($complaint->id, $request->user()->id)) {
                abort(response()->json(['message' => 'Tidak ditemukan.'], 404));
            }

            if (! in_array($newStatus, $allowed[$complaint->status] ?? [], true)) {
                abort(response()->json([
                    'message' => "Transisi status dari '{$complaint->status}' ke '{$newStatus}' tidak valid.",
                ], 422));
            }

            ComplaintHistory::create([
                'complaint_id' => $complaint->id,
                'user_id' => $request->user()->id,
                'old_status' => $complaint->status,
                'new_status' => $newStatus,
                'notes' => $notes,
            ]);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'activity' => 'change_status',
                'description' => "{$complaint->ticket_number}: {$complaint->status} -> {$newStatus}.",
            ]);

            $complaint->update(['status' => $newStatus]);

            return $complaint;
        });

        return response()->json(['complaint' => $complaint->load('category:id,name')]);
    }

    public function histories(Request $request, int $id): JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        if (! $this->isActiveAssignment($complaint->id, $request->user()->id)) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        return response()->json([
            'histories' => $complaint->histories()->with('user:id,name')->latest('created_at')->get(),
        ]);
    }

    public function followUps(Request $request, int $id): JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        if (! $this->isActiveAssignment($complaint->id, $request->user()->id)) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        return response()->json([
            'follow_ups' => $complaint->followUps()->with('user:id,name')->latest()->get(),
        ]);
    }

    public function downloadEvidence(Request $request, int $id, int $evidenceId): StreamedResponse|JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        if (! $this->isActiveAssignment($complaint->id, $request->user()->id)) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        $evidence = $complaint->evidences()->findOrFail($evidenceId);

        abort_unless(Storage::disk('local')->exists($evidence->file_path), 404);

        return Storage::disk('local')->response($evidence->file_path, $evidence->file_name);
    }

    private function isActiveAssignment(int $complaintId, int $officerId): bool
    {
        return Assignment::where('complaint_id', $complaintId)
            ->where('officer_id', $officerId)
            ->where('is_active', true)
            ->exists();
    }
}
