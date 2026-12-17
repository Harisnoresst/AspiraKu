export type Role = 'pelapor' | 'petugas' | 'super_admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  photo_url?: string | null;
}

export function roleHomePath(role: Role): string {
  switch (role) {
    case 'super_admin':
      return '/admin';
    case 'petugas':
      return '/petugas';
    default:
      return '/pelapor';
  }
}

export function roleLabel(role: Role): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'petugas':
      return 'Petugas';
    default:
      return 'Pelapor';
  }
}

// Endpoint halaman login per peran (tiap peran punya pintu masuk sendiri)
export function roleLoginPath(role: Role): string {
  switch (role) {
    case 'super_admin':
      return '/login/admin';
    case 'petugas':
      return '/login/petugas';
    default:
      return '/login';
  }
}