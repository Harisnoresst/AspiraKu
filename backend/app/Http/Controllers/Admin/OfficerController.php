<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreOfficerRequest;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OfficerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::where('role', 'petugas')
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search');
                $q->where(function ($q) use ($s) {
                    $q->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%");
                });
            })
            ->orderBy('name');

        return response()->json(
            $query->paginate((int) $request->query('per_page', '15'))
        );
    }

    public function store(StoreOfficerRequest $request): JsonResponse
    {
        $officer = User::create([
            'name' => $request->input('name'),
            'email' => $request->input('email'),
            'password' => $request->input('password'), // di-hash otomatis (cast)
            'role' => 'petugas',
            'phone' => $request->input('phone'),
            'is_active' => true,
        ]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'activity' => 'create_officer',
            'description' => "Petugas '{$officer->name}' dibuat.",
        ]);

        return response()->json(['officer' => $officer->only('id', 'name', 'email', 'phone', 'role', 'is_active')], 201);
    }

    public function update(Request $request, User $officer): JsonResponse
    {
        // hanya boleh mengelola user ber-role petugas
        if ($officer->role !== 'petugas') {
            return response()->json(['message' => 'Bukan akun petugas.'], 404);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'email' => ['sometimes', 'required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($officer->id)],
            'phone' => ['nullable', 'string', 'max:20'],
            'password' => ['nullable', \Illuminate\Validation\Rules\Password::min(8)],
        ]);

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $officer->update($data);

        return response()->json(['officer' => $officer->only('id', 'name', 'email', 'phone', 'role', 'is_active')]);
    }

    public function toggleActive(Request $request, User $officer): JsonResponse
    {
        if ($officer->role !== 'petugas') {
            return response()->json(['message' => 'Bukan akun petugas.'], 404);
        }

        $officer->update(['is_active' => ! $officer->is_active]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'activity' => 'toggle_officer',
            'description' => "Petugas '{$officer->name}' " . ($officer->is_active ? 'diaktifkan' : 'dinonaktifkan') . '.',
        ]);

        return response()->json(['officer' => $officer->only('id', 'name', 'email', 'phone', 'role', 'is_active')]);
    }
}
