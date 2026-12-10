<?php

namespace App\Http\Controllers\Pelapor;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        // agregasi di SQL (GROUP BY), bukan di JS
        $byStatus = \App\Models\Complaint::where('user_id', $userId)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $total = \App\Models\Complaint::where('user_id', $userId)->count();

        $recent = \App\Models\Complaint::where('user_id', $userId)
            ->with('category:id,name')
            ->latest()->limit(5)->get();

        return response()->json([
            'total' => $total,
            'by_status' => $byStatus,
            'recent' => $recent,
        ]);
    }
}
