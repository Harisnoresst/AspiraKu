<?php

namespace App\Policies;

use App\Models\Category;
use App\Models\User;

class CategoryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    public function update(User $user, Category $category): bool
    {
        return $user->isSuperAdmin();
    }

    // Kategori yang sudah dipakai tidak boleh dihapus (aturan bagian 5.7)
    public function delete(User $user, Category $category): bool
    {
        return $user->isSuperAdmin() && ! $category->complaints()->exists();
    }
}
