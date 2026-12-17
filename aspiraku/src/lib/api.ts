import axios from 'axios';

// Semua panggilan API lewat sini (satu ApiClient untuk seluruh app)
export const api = axios.create({
  // di Docker/produksi: VITE_API_URL=/api (relatif, diproxy Caddy).
  // fallback dev tanpa env: Laravel local.
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Kalau token invalid/kedaluwarsa, paksa logout
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> };
    if (data?.errors) {
      const first = Object.values(data.errors)[0];
      if (first?.[0]) return first[0];
    }
    if (data?.message) return data.message;
    return 'Terjadi kesalahan koneksi ke server.';
  }
  return 'Terjadi kesalahan yang tidak diketahui.';
}
