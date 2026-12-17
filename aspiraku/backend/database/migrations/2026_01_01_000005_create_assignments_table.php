<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('officer_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('assigned_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('assigned_at')->useCurrent();
            $table->timestamp('ended_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('complaint_id');
            $table->index('officer_id');
            // "satu pengaduan = satu assignment aktif" ditegakkan di controller (transaction + lock),
            // bukan unique index, karena penugasan lama yang nonaktif harus boleh lebih dari satu.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assignments');
    }
};
