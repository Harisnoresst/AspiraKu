<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // Registrasi publik HANYA membuat pelapor (role dikunci di server)
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name' => $request->input('name'),
            'email' => $request->input('email'),
            'password' => $request->input('password'), // di-hash otomatis (cast)
            'role' => 'pelapor',
            'phone' => $request->input('phone'),
            'is_active' => true,
        ]);

        return response()->json([
            'user' => $this->formatUser($user),
            'token' => $user->createToken('auth')->plainTextToken,
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        // rate-limit: maks 5 percobaan per menit per email+IP
        $throttleKey = strtolower($request->input('email')) . '|' . $request->ip();
        RateLimiter::tooManyAttempts($throttleKey, 5) && throw ValidationException::withMessages([
            'email' => 'Terlalu banyak percobaan login. Coba lagi dalam satu menit.',
        ]);

        $user = User::where('email', $request->input('email'))->first();

        if (! $user || ! Hash::check($request->input('password'), $user->password)) {
            RateLimiter::hit($throttleKey);

            throw ValidationException::withMessages([
                'email' => 'Email atau password salah.',
            ]);
        }

        // akun nonaktif tidak boleh login
        if (! $user->is_active) {
            return response()->json(['message' => 'Akun Anda dinonaktifkan. Hubungi admin.'], 403);
        }

        RateLimiter::clear($throttleKey);

        ActivityLog::create([
            'user_id' => $user->id,
            'activity' => 'login',
            'description' => "User {$user->email} login.",
        ]);

        return response()->json([
            'user' => $this->formatUser($user),
            'token' => $user->createToken('auth')->plainTextToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->formatUser($request->user())]);
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'phone' => $user->phone,
        ];
    }
}
