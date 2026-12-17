<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Complaint extends Model
{
    protected $fillable = [
        'ticket_number', 'user_id', 'category_id', 'title', 'description', 'location', 'status',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function evidences(): HasMany
    {
        return $this->hasMany(ComplaintEvidence::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(Assignment::class);
    }

    // penugasan aktif (satu per pengaduan)
    public function activeAssignment(): HasMany
    {
        return $this->hasMany(Assignment::class)->where('is_active', true);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(ComplaintHistory::class);
    }

    public function followUps(): HasMany
    {
        return $this->hasMany(FollowUp::class);
    }

    // scope: hanya pengaduan yang ditugaskan ke petugas tertentu (assignment aktif)
    public function scopeAssignedTo(Builder $query, int $officerId): Builder
    {
        return $query->whereHas('assignments', function (Builder $q) use ($officerId) {
            $q->where('officer_id', $officerId)->where('is_active', true);
        });
    }
}
