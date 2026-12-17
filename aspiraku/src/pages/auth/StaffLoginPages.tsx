import { Link } from 'react-router-dom';
import { authLink } from '@/components/AuthLayout';
import PortalLogin from './PortalLogin';

const back = <>Bukan bagian dari tim? <Link to="/login" className={authLink}>Ke halaman masuk umum</Link></>;

export function PetugasLoginPage() {
  return <PortalLogin variant="petugas" expectedRole="petugas" title="Masuk Petugas" subtitle="Gunakan akun petugas Anda untuk mengakses daftar tugas." footer={back} />;
}

export function AdminLoginPage() {
  return <PortalLogin variant="admin" expectedRole="super_admin" title="Masuk Administrator" subtitle="Akses khusus pengelola sistem Aspiraku." footer={back} />;
}
