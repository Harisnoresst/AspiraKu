<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCategoryRequest;
use App\Http\Requests\Admin\UpdateCategoryRequest;
use App\Models\ActivityLog;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Category::query()
            ->when($request->filled('search'), fn ($q) => $q->where('name', 'like', '%' . $request->string('search') . '%'))
            ->when($request->has('is_active'), fn ($q) => $q->where('is_active', $request->boolean('is_active')))
            ->orderBy('name');

        return response()->json(
            $query->paginate((int) $request->query('per_page', '15'))
        );
    }

    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $category = Category::create($request->validated() + ['is_active' => true]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'activity' => 'create_category',
            'description' => "Kategori '{$category->name}' dibuat.",
        ]);

        return response()->json(['category' => $category], 201);
    }

    public function update(UpdateCategoryRequest $request, Category $category): JsonResponse
    {
        $category->update($request->validated());

        return response()->json(['category' => $category]);
    }

    // Toggle aktif/nonaktif — kategori dipakai tidak boleh hard delete
    public function toggleActive(Request $request, Category $category): JsonResponse
    {
        $category->update(['is_active' => ! $category->is_active]);

        return response()->json(['category' => $category]);
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        if ($category->complaints()->exists()) {
            return response()->json([
                'message' => 'Kategori sudah digunakan pengaduan. Nonaktifkan saja, jangan dihapus.',
            ], 422);
        }

        $category->delete();

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'activity' => 'delete_category',
            'description' => "Kategori '{$category->name}' dihapus.",
        ]);

        return response()->json(['message' => 'Kategori dihapus.']);
    }
}
