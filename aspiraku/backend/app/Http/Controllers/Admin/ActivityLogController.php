<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ActivityLogController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $query = ActivityLog::with('user:id,name')
            ->when($request->filled('search'), fn ($q) => $q->where(function ($q) use ($request) {
                $s = $request->string('search');
                $q->where('activity', 'like', "%{$s}%")->orWhere('description', 'like', "%{$s}%");
            }))
            ->latest('created_at');

        return response()->json(
            $query->paginate((int) $request->query('per_page', '20'))
        );
    }
}
