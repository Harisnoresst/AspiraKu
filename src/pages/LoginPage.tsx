import { Link } from 'react-router-dom';
import { authLink } from '@/components/AuthLayout';
import PortalLogin from '@/pages/auth/PortalLogin';

// Halaman masuk umum (warga). Peran tidak bisa dipilih; petugas & admin punya endpoint sendiri.
export default function LoginPage() {
  return (
    <PortalLogin variant="warga" expectedRole="pelapor" title="Selamat datang kembali" subtitle="Masuk untuk melihat dan mengelola pengaduan Anda."
      footer={<>Belum punya akun? <Link to="/register" className={authLink}>Daftar sekarang</Link></>} />
  );
}
