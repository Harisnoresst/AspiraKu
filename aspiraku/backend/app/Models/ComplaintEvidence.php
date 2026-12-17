<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ComplaintEvidence extends Model
{
    public $timestamps = false;

    protected $fillable = ['complaint_id', 'file_name', 'file_path', 'file_type', 'uploaded_at'];
    protected $table = 'complaint_evidences';

    protected function casts(): array
    {
        return ['uploaded_at' => 'datetime'];
    }

    public function complaint(): BelongsTo
    {
        return $this->belongsTo(Complaint::class);
    }
}
