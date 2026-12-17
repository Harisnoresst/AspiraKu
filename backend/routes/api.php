<?php

use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AssignmentController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\ComplaintController as AdminComplaintController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\OfficerController;
use App\Http\Controllers\Admin\StatisticsController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Pelapor\ComplaintController as PelaporComplaintController;
use App\Http\Controllers\Pelapor\DashboardController as PelaporDashboardController;
use App\Http\Controllers\Petugas\ComplaintController as PetugasComplaintController;
use App\Http\Controllers\Petugas\DashboardController as PetugasDashboardController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

// ---- Publik ----
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
// Dibungkus ['data' => ...] agar sama dengan format paginasi yang dibaca frontend (categories.data)
Route::get('/public/categories', fn () => response()->json([
    'data' => \App\Models\Category::where('is_active', true)->orderBy('name')->get(['id', 'name', 'description']),
]));

// ---- Terautentikasi (Sanctum) ----
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);

    Route::middleware('role:pelapor')->prefix('pelapor')->group(function () {
        Route::get('/dashboard', PelaporDashboardController::class);

        Route::get('/complaints', [PelaporComplaintController::class, 'index']);
        Route::post('/complaints', [PelaporComplaintController::class, 'store']);
        Route::get('/complaints/{id}', [PelaporComplaintController::class, 'show']);
        Route::get('/complaints/{id}/histories', [PelaporComplaintController::class, 'histories']);
        Route::get('/complaints/{id}/follow-ups', [PelaporComplaintController::class, 'followUps']);
        Route::get('/complaints/{id}/evidences/{evidenceId}', [PelaporComplaintController::class, 'downloadEvidence']);
    });

    Route::middleware('role:petugas')->prefix('petugas')->group(function () {
        Route::get('/dashboard', PetugasDashboardController::class);

        Route::get('/complaints', [PetugasComplaintController::class, 'index']);
        Route::get('/complaints/{id}', [PetugasComplaintController::class, 'show']);
        Route::post('/complaints/{id}/verify', [PetugasComplaintController::class, 'verify']);
        Route::post('/complaints/{id}/follow-ups', [PetugasComplaintController::class, 'storeFollowUp']);
        Route::patch('/complaints/{id}/status', [PetugasComplaintController::class, 'updateStatus']);
        Route::get('/complaints/{id}/histories', [PetugasComplaintController::class, 'histories']);
        Route::get('/complaints/{id}/follow-ups', [PetugasComplaintController::class, 'followUps']);
        Route::get('/complaints/{id}/evidences/{evidenceId}', [PetugasComplaintController::class, 'downloadEvidence']);
    });

    Route::middleware('role:super_admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', AdminDashboardController::class);
        Route::get('/statistics', StatisticsController::class);
        Route::get('/activity-logs', ActivityLogController::class);

        Route::get('/complaints', [AdminComplaintController::class, 'index']);
        Route::get('/complaints/{id}', [AdminComplaintController::class, 'show']);
        Route::get('/complaints/{id}/evidences/{evidenceId}', [AdminComplaintController::class, 'downloadEvidence']);

        // CRUD kategori (tanpa hard delete jika sudah dipakai)
        Route::get('/categories', [CategoryController::class, 'index']);
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
        Route::patch('/categories/{category}/toggle-active', [CategoryController::class, 'toggleActive']);
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

        // CRUD petugas
        Route::get('/officers', [OfficerController::class, 'index']);
        Route::post('/officers', [OfficerController::class, 'store']);
        Route::put('/officers/{officer}', [OfficerController::class, 'update']);
        Route::patch('/officers/{officer}/toggle-active', [OfficerController::class, 'toggleActive']);

        // penugasan
        Route::get('/assignments', [AssignmentController::class, 'index']);
        Route::post('/assignments', [AssignmentController::class, 'store']);
    });
});
