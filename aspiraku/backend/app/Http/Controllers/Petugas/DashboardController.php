<?php

namespace App\Http\Controllers\Petugas;

use App\Http\Controllers\Controller;
use App\Models\Complaint;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $officerId = $request->user()->id;

        // agregasi di SQL (GROUP BY), hanya pengaduan yang ditugaskan aktif
        $base = Complaint::whereHas('assignments', fn ($q) => $q->where('officer_id', $officerId)->where('is_active', true));

        $byStatus = (clone $base)->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $total = (clone $base)->count();

        $recent = (clone $base)->with('category:id,name')->latest()->limit(5)->get();

        return response()->json([
            'total' => $total,
            'by_status' => $byStatus,
            'recent' => $recent,
        ]);
    }
}
