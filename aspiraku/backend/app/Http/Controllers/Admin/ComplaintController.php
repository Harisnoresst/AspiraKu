<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Complaint;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ComplaintController extends Controller
{
    // Admin melihat SEMUA pengaduan, dengan pencarian + filter lengkap
    public function index(Request $request): JsonResponse
    {
        $query = Complaint::with(['category:id,name', 'user:id,name'])
            ->when($request->filled('search'), fn ($q) => $q->where(function ($q) use ($request) {
                $s = $request->string('search');
                $q->where('title', 'like', "%{$s}%")
                    ->orWhere('ticket_number', 'like', "%{$s}%")
                    ->orWhere('description', 'like', "%{$s}%");
            }))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('category_id'), fn ($q) => $q->where('category_id', $request->input('category_id')))
            ->when($request->filled('officer_id'), fn ($q) => $q->whereHas('assignments', fn ($a) => $a->where('officer_id', $request->input('officer_id'))->where('is_active', true)))
            ->when($request->filled('date_from'), fn ($q) => $q->whereDate('created_at', '>=', $request->input('date_from')))
            ->when($request->filled('date_to'), fn ($q) => $q->whereDate('created_at', '<=', $request->input('date_to')))
            ->latest();

        return response()->json(
            $query->paginate((int) $request->query('per_page', '10'))
        );
    }

    public function show(int $id): JsonResponse
    {
        $complaint = Complaint::with([
            'category:id,name', 'user:id,name,email',
            'evidences:id,complaint_id,file_name,file_type,uploaded_at',
            'assignments' => fn ($q) => $q->with('officer:id,name,email', 'assigner:id,name')->orderByDesc('is_active'),
        ])->findOrFail($id);

        return response()->json(['complaint' => $complaint]);
    }

    // Admin berhak melihat/mengunduh bukti dari semua pengaduan
    public function downloadEvidence(int $id, int $evidenceId): StreamedResponse|JsonResponse
    {
        $complaint = Complaint::findOrFail($id);
        $evidence = $complaint->evidences()->findOrFail($evidenceId);

        abort_unless(Storage::disk('local')->exists($evidence->file_path), 404);

        return Storage::disk('local')->response($evidence->file_path, $evidence->file_name);
    }
}