<?php

namespace App\Http\Controllers\Pelapor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Pelapor\StoreComplaintRequest;
use App\Models\ActivityLog;
use App\Models\Complaint;
use App\Models\ComplaintEvidence;
use App\Models\ComplaintHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ComplaintController extends Controller
{
    // Pelapor HANYA melihat laporannya sendiri (aturan bagian 5.6)
    public function index(Request $request): JsonResponse
    {
        $query = Complaint::where('user_id', $request->user()->id)
            ->with('category:id,name')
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

    public function store(StoreComplaintRequest $request): JsonResponse
    {
        // tiket + pengaduan + bukti + history + log dalam SATU transaction (aturan 5.5)
        $complaint = DB::transaction(function () use ($request) {
            $complaint = Complaint::create([
                'ticket_number' => $this->generateTicketNumber(),
                'user_id' => $request->user()->id,
                'category_id' => $request->input('category_id'),
                'title' => $request->input('title'),
                'description' => $request->input('description'),
                'location' => $request->input('location'),
                'status' => 'menunggu',
            ]);

            foreach ($request->file('evidences', []) as $file) {
                // nama file di-generate UUID, disimpan di disk privat (bukan public/)
                $path = $file->storeAs('evidences', $file->hashName(), 'local');

                ComplaintEvidence::create([
                    'complaint_id' => $complaint->id,
                    'file_name' => $file->getClientOriginalName(),
                    'file_path' => $path,
                    'file_type' => $file->getMimeType(),
                    'uploaded_at' => now(),
                ]);
            }

            ComplaintHistory::create([
                'complaint_id' => $complaint->id,
                'user_id' => $request->user()->id,
                'old_status' => null,
                'new_status' => 'menunggu',
                'notes' => 'Pengaduan dibuat.',
            ]);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'activity' => 'create_complaint',
                'description' => "Pengaduan {$complaint->ticket_number} dibuat.",
            ]);

            return $complaint;
        });

        return response()->json([
            'complaint' => $complaint->load('category:id,name', 'evidences'),
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $complaint = Complaint::with('category:id,name', 'evidences:id,complaint_id,file_name,file_type,uploaded_at')
            ->findOrFail($id);

        // 404 kalau bukan milik pelapor ini
        if ($complaint->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        return response()->json(['complaint' => $complaint]);
    }

    public function histories(Request $request, int $id): JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        if ($complaint->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        return response()->json([
            'histories' => $complaint->histories()->with('user:id,name')->latest('created_at')->get(),
        ]);
    }

    public function followUps(Request $request, int $id): JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        if ($complaint->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        return response()->json([
            'follow_ups' => $complaint->followUps()->with('user:id,name')->latest()->get(),
        ]);
    }

    // Akses bukti lewat endpoint ber-policy (stream dari disk privat)
    public function downloadEvidence(Request $request, int $id, int $evidenceId): StreamedResponse|BinaryFileResponse|JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        if ($complaint->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Tidak ditemukan.'], 404);
        }

        $evidence = ComplaintEvidence::where('complaint_id', $id)->findOrFail($evidenceId);

        abort_unless(Storage::disk('local')->exists($evidence->file_path), 404);

        return Storage::disk('local')->response($evidence->file_path, $evidence->file_name);
    }

    // format TKT-YYYYMMDD-XXXX, unik per hari
    private function generateTicketNumber(): string
    {
        $prefix = 'TKT-' . now()->format('Ymd') . '-';
        $seq = (int) Complaint::whereDate('created_at', today())->count() + 1;

        $ticket = $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);

        // antisipasi tabrakan nomor (mis. record dihapus/di-seed manual)
        while (Complaint::where('ticket_number', $ticket)->exists()) {
            $seq++;
            $ticket = $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
        }

        return $ticket;
    }
}
