<?php

namespace App\Http\Requests\Pelapor;

use Illuminate\Foundation\Http\FormRequest;

class StoreComplaintRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isReporter();
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:150'],
            'category_id' => ['required', 'integer', 'exists:categories,id,is_active,1'],
            'description' => ['required', 'string', 'max:5000'],
            'location' => ['required', 'string', 'max:255'],
            // maks 5 file, masing-masing jpg/jpeg/png/pdf maks 2MB (aturan bagian 6)
            'evidences' => ['nullable', 'array', 'max:5'],
            'evidences.*' => ['file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'evidences.max' => 'Maksimal 5 file bukti.',
            'evidences.*.max' => 'Ukuran tiap file maksimal 2 MB.',
            'evidences.*.mimes' => 'Format file harus jpg, jpeg, png, atau pdf.',
            'category_id.exists' => 'Kategori tidak valid atau tidak aktif.',
        ];
    }
}
