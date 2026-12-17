<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Complaint;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        // agregasi di SQL (GROUP BY), bukan di JS
        $byStatus = Complaint::selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        $byCategory = Complaint::join('categories', 'categories.id', '=', 'complaints.category_id')
            ->selectRaw('categories.name as name, COUNT(*) as total')
            ->groupBy('categories.name')
            ->orderByDesc('total')
            ->pluck('total', 'name');

        // 6 bulan terakhir
        $monthly = Complaint::selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as total")
            ->where('created_at', '>=', now()->subMonths(6)->startOfMonth())
            ->groupBy('month')
            ->orderBy('month')
            ->pluck('total', 'month');

        return response()->json([
            'total_complaints' => Complaint::count(),
            'total_officers' => User::where('role', 'petugas')->count(),
            'total_reporters' => User::where('role', 'pelapor')->count(),
            'unassigned' => Complaint::whereDoesntHave('assignments', fn ($q) => $q->where('is_active', true))
                ->whereIn('status', ['menunggu'])->count(),
            'by_status' => $byStatus,
            'by_category' => $byCategory,
            'monthly' => $monthly,
            'recent_logs' => ActivityLog::with('user:id,name')->latest('created_at')->limit(5)->get(),
        ]);
    }
}
