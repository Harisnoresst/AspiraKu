import { useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { roleHomePath, type Role } from '@/lib/auth';
import { apiErrorMessage } from '@/lib/api';
import AuthLayout, { authInput, authLabel, authSubmit, type AuthVariant } from '@/components/AuthLayout';

const input = authInput;

interface Props { variant: AuthVariant; expectedRole: Role; title: string; subtitle: string; footer: ReactNode }

// Satu form login, tiap peran punya endpoint (URL) sendiri. Peran TIDAK dipilih pengguna:
// setelah autentikasi, role dari server harus cocok dengan halaman yang dipakai.
export default function PortalLogin({ variant, expectedRole, title, subtitle, footer }: Props) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role !== expectedRole) {
        await logout();
        setError('Akun ini tidak dapat masuk melalui halaman ini.');
        return;
      }
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from ?? roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout variant={variant} title={title} subtitle={subtitle} footer={footer}>
      {error && (
        <div role="alert" className="anim-pop mt-6 flex items-start gap-2 rounded-2xl border border-red-300/60 bg-red-500/20 px-4 py-3 text-sm text-white">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span>
        </div>
      )}
      <form onSubmit={onSubmit} className="mt-7 space-y-5">
        <div>
          <label htmlFor="email" className={authLabel}>Email</label>
          <div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" className={input} /></div>
        </div>
        <div>
          <label htmlFor="password" className={authLabel}>Kata Sandi</label>
          <div className="relative"><LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-white/70" />
            <input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan kata sandi" className={`${input} pr-12`} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-white/70 hover:text-white">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
        </div>
        <button type="submit" disabled={submitting}
          className={authSubmit}>
          {submitting ? 'Memproses...' : 'Masuk'}{submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </AuthLayout>
  );
}
