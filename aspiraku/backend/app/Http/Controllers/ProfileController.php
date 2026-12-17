<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    // profil seragam untuk semua role
    public function show(Request $request): JsonResponse
    {
        $u = $request->user();

        return response()->json(['user' => [
            'id' => $u->id, 'name' => $u->name, 'email' => $u->email,
            'role' => $u->role, 'phone' => $u->phone, 'is_active' => $u->is_active,
        ]]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:20'],
            // password opsional; kalau diisi minimal 8
            'password' => ['nullable', \Illuminate\Validation\Rules\Password::min(8)],
        ]);

        $u = $request->user();
        $u->name = $data['name'];
        $u->phone = $data['phone'] ?? null;
        if (! empty($data['password'])) {
            $u->password = $data['password']; // di-hash otomatis (cast)
        }
        $u->save();

        return response()->json(['user' => [
            'id' => $u->id, 'name' => $u->name, 'email' => $u->email,
            'role' => $u->role, 'phone' => $u->phone,
        ]]);
    }
}
