<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Assignment;
use App\Models\Complaint;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AssignmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Assignment::with([
            'complaint:id,ticket_number,title,status,category_id',
            'complaint.category:id,name',
            'officer:id,name,email',
        ])
            ->when($request->filled('search'), fn ($q) => $q->where(function ($q) use ($request) {
                $s = $request->string('search');
                $q->whereHas('complaint', fn ($c) => $c->where('title', 'like', "%{$s}%")->orWhere('ticket_number', 'like', "%{$s}%"))
                    ->orWhereHas('officer', fn ($o) => $o->where('name', 'like', "%{$s}%"));
            }))
            ->when($request->has('is_active'), fn ($q) => $q->where('is_active', $request->boolean('is_active')))
            ->when($request->filled('officer_id'), fn ($q) => $q->where('officer_id', $request->input('officer_id')))
            ->latest('assigned_at');

        return response()->json(
            $query->paginate((int) $request->query('per_page', '15'))
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'complaint_id' => ['required', 'integer', 'exists:complaints,id'],
            'officer_id' => ['required', 'integer', 'exists:users,id,role,petugas,is_active,1'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $complaint = Complaint::findOrFail($data['complaint_id']);

        // pengaduan selesai/ditolak tidak bisa ditugaskan lagi (aturan 5.4)
        if (in_array($complaint->status, ['selesai', 'ditolak'])) {
            return response()->json(['message' => 'Pengaduan sudah selesai/ditolak, tidak bisa ditugaskan.'], 422);
        }

        // satu pengaduan = satu assignment aktif; replace dalam transaction + lock agar tidak balapan
        $assignment = DB::transaction(function () use ($request, $data, $complaint) {
            $old = Assignment::where('complaint_id', $complaint->id)
                ->where('is_active', true)
                ->lockForUpdate()
                ->first();

            if ($old) {
                $old->update(['is_active' => false, 'ended_at' => now()]);
            }

            $assignment = Assignment::create([
                'complaint_id' => $complaint->id,
                'officer_id' => $data['officer_id'],
                'assigned_by' => $request->user()->id,
                'assigned_at' => now(),
                'is_active' => true,
                'notes' => $data['notes'] ?? null,
            ]);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'activity' => 'assign_officer',
                'description' => "Menugaskan petugas #{$data['officer_id']} untuk {$complaint->ticket_number}.",
            ]);

            return $assignment;
        });

        return response()->json(['assignment' => $assignment->load('officer:id,name,email')], 201);
    }
}
