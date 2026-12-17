import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, LockKeyhole, Mail, Phone, User, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { roleHomePath } from '@/lib/auth';
import { apiErrorMessage } from '@/lib/api';
import AuthLayout, { authInput, authLabel, authLink, authSubmit } from '@/components/AuthLayout';

const input = authInput;
const Icon = ({ children }: { children: React.ReactNode }) => <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/70">{children}</span>;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // kekuatan password: panjang + variasi karakter
  const strength = useMemo(() => {
    const p = form.password;
    return [p.length >= 8, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  }, [form.password]);
  const sLabel = ['', 'Lemah', 'Cukup', 'Baik', 'Kuat'][strength];

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({ name: form.name, email: form.email, password: form.password, phone: form.phone || undefined });
      navigate(roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Buat akun pelapor" subtitle="Daftar gratis dan mulai sampaikan aspirasi Anda."
      footer={<>Sudah punya akun? <Link to="/login" className={authLink}>Masuk di sini</Link></>}>
      {error && (
        <div role="alert" className="anim-pop mt-6 flex items-start gap-2 rounded-2xl border border-red-300/60 bg-red-500/20 px-4 py-3 text-sm text-white">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span>
        </div>
      )}
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div><label htmlFor="name" className={authLabel}>Nama lengkap</label>
          <div className="relative"><Icon><User className="h-4 w-4" /></Icon><input id="name" type="text" required autoComplete="name" value={form.name} onChange={set('name')} placeholder="Nama Anda" className={input} /></div></div>
        <div><label htmlFor="email" className={authLabel}>Email</label>
          <div className="relative"><Icon><Mail className="h-4 w-4" /></Icon><input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="nama@contoh.com" className={input} /></div></div>
        <div><label htmlFor="phone" className={authLabel}>No. HP <span className="font-normal text-white/60">(opsional)</span></label>
          <div className="relative"><Icon><Phone className="h-4 w-4" /></Icon><input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="08xxxxxxxxxx" className={input} /></div></div>
        <div><label htmlFor="password" className={authLabel}>Password <span className="font-normal text-white/60">(min. 8 karakter)</span></label>
          <div className="relative"><Icon><LockKeyhole className="h-4 w-4" /></Icon>
            <input id="password" type={show ? 'text' : 'password'} required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="Buat password" className={`${input} pr-12`} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-white/70 hover:text-white">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
          {form.password && (
            <div className="mt-2 flex items-center gap-3" aria-live="polite">
              <div className="flex flex-1 gap-1">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength ? (strength < 3 ? 'bg-amber-300' : 'bg-[#9FC1FF]') : 'bg-white/20'}`} />)}</div>
              <span className="w-12 text-xs font-semibold text-white/80">{sLabel}</span>
            </div>
          )}</div>
        <button type="submit" disabled={submitting}
          className={authSubmit}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}{submitting ? 'Mendaftarkan...' : 'Buat akun'}
        </button>
      </form>
    </AuthLayout>
  );
}
