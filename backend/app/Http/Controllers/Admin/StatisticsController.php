<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Complaint;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StatisticsController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        // filter rentang tanggal opsional
        $base = Complaint::query()
            ->when($request->filled('date_from'), fn ($q) => $q->whereDate('created_at', '>=', $request->input('date_from')))
            ->when($request->filled('date_to'), fn ($q) => $q->whereDate('created_at', '<=', $request->input('date_to')));

        return response()->json([
            'by_status' => (clone $base)->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status'),
            'by_category' => (clone $base)->join('categories', 'categories.id', '=', 'complaints.category_id')
                ->selectRaw('categories.name as name, COUNT(*) as total')
                ->groupBy('categories.name')
                ->orderByDesc('total')
                ->pluck('total', 'name'),
            'monthly' => (clone $base)->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as total")
                ->groupBy('month')->orderBy('month')->pluck('total', 'month'),
            'by_officer' => (clone $base)->join('assignments', fn ($j) => $j->on('assignments.complaint_id', '=', 'complaints.id')->where('assignments.is_active', true))
                ->join('users', 'users.id', '=', 'assignments.officer_id')
                ->selectRaw('users.name as name, COUNT(*) as total')
                ->groupBy('users.name')
                ->orderByDesc('total')
                ->pluck('total', 'name'),
            'avg_hours_to_done' => round(
                (float) (clone $base)->whereIn('status', ['selesai'])
                    ->selectRaw('AVG(TIMESTAMPDIFF(HOUR, created_at, updated_at)) as avg_h')->value('avg_h'),
                1
            ),
        ]);
    }
}
