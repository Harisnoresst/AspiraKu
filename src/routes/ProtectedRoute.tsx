import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { roleLoginPath, type Role } from '@/lib/auth';

// Melindungi route: wajib login + role sesuai (pemeriksaan UI, backend tetap otoritas)
export default function ProtectedRoute({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={roleLoginPath(role)} state={{ from: location }} replace />;
  }

  if (user.role !== role) {
    return <Navigate to={user.role === 'pelapor' ? '/pelapor' : user.role === 'petugas' ? '/petugas' : '/admin'} replace />;
  }

  return <>{children}</>;
}
