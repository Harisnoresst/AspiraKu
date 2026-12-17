import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LogOut, Mail, Phone, Save, ShieldCheck, Trash2, User as UserIcon, UserCircle2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { roleLabel, roleLoginPath } from '@/lib/auth';
import { useAuth } from '@/context/AuthContext';
import { ErrorState, LoadingState } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';

type Tab = 'info' | 'security';

const MAX_PHOTO = 2 * 1024 * 1024;
const inputBase = 'w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#4A7CE0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4A7CE0]/25 disabled:cursor-not-allowed disabled:text-slate-400';

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
}

function Field({ label, hint, icon, children }: { label: string; hint?: string; icon: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
        {children}
      </span>
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<Tab>('info');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [photoUrl, setPhotoUrl] = useState<string | null>(user?.photo_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    api
      .get('/profile')
      .then((res) => {
        setName(res.data.user.name);
        setPhone(res.data.user.phone ?? '');
        setPhotoUrl(res.data.user.photo_url ?? null);
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const changeTab = (t: Tab) => { setTab(t); setError(''); setSuccess(''); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await api.put('/profile', { name, phone: phone || null, password: password || undefined });
      updateUser({ name, phone: phone || null });
      setSuccess(tab === 'security' ? 'Kata sandi berhasil diperbarui.' : 'Profil berhasil diperbarui.');
      setPassword('');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ---- foto profil: pilih file -> pratinjau langsung -> unggah ----
  const onPickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setPhotoError('Format foto harus JPG, PNG, atau WebP.'); return; }
    if (file.size > MAX_PHOTO) { setPhotoError('Ukuran foto maksimal 2 MB.'); return; }

    const previous = photoUrl;
    const preview = URL.createObjectURL(file);
    setPhotoUrl(preview);
    setUploading(true);
    try {
      const body = new FormData();
      body.append('photo', file);
      const res = await api.post<{ user: { photo_url?: string | null } }>('/profile/photo', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      const url = res.data.user?.photo_url ?? preview;
      setPhotoUrl(url);
      updateUser({ photo_url: url });
    } catch (err) {
      setPhotoUrl(previous);
      setPhotoError(apiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async () => {
    setPhotoError('');
    setUploading(true);
    try {
      await api.delete('/profile/photo');
      setPhotoUrl(null);
      updateUser({ photo_url: null });
    } catch (err) {
      setPhotoError(apiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    if (!user) return;
    setLoggingOut(true);
    const target = roleLoginPath(user.role);
    await logout();
    navigate(target, { replace: true });
  };

  const tabBtn = (on: boolean) =>
    `flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition ${on ? 'bg-[#EAF1FF] text-[#2457C5]' : 'text-slate-600 hover:bg-slate-50'}`;

  return (
    <>
      <PageHeader icon={UserCircle2} label="Akun saya" title="Profil" desc="Kelola data akun, foto profil, dan keamanan kata sandi Anda." />
      <Section>
        {loading ? (
          <LoadingState />
        ) : (
          <div className="anim-in grid items-start gap-6 lg:grid-cols-[320px_1fr]">
            {/* ===== Kartu kiri: foto + menu ===== */}
            <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <div className="rounded-full bg-[#EAF1FF] p-1.5 ring-1 ring-[#C5DAFF]">
                    <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#4A7CE0] to-[#2457C5] text-4xl font-extrabold text-white">
                      {photoUrl ? <img src={photoUrl} alt={`Foto ${name}`} className="h-full w-full object-cover" /> : initials(name)}
                      {uploading && (
                        <span className="absolute inset-0 flex items-center justify-center bg-[#0E1B3D]/55"><Loader2 className="h-7 w-7 animate-spin" /></span>
                      )}
                    </div>
                  </div>
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} aria-label="Ganti foto profil"
                    className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-[#4A7CE0] text-white shadow-md transition hover:bg-[#2457C5] active:scale-95 disabled:opacity-60">
                    <Camera className="h-4 w-4" />
                  </button>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickPhoto} className="hidden" />
                </div>

                <h2 className="mt-4 text-xl font-extrabold text-[#0E1B3D]">{name || user?.name}</h2>
                <p className="mt-0.5 break-all text-sm text-slate-500">{user?.email}</p>
                <span className="mt-3 inline-flex rounded-full bg-[#EAF1FF] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">{user ? roleLabel(user.role) : ''}</span>

                {photoUrl && !uploading && (
                  <button type="button" onClick={removePhoto} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" /> Hapus foto
                  </button>
                )}
                {photoError && <p role="alert" className="mt-3 text-xs font-medium text-red-600">{photoError}</p>}
                <p className="mt-3 text-[11px] text-slate-400">JPG, PNG, atau WebP. Maks 2 MB.</p>
              </div>

              <div className="my-5 h-px bg-slate-100" />

              <nav className="space-y-1" aria-label="Menu profil">
                <button type="button" onClick={() => changeTab('info')} className={tabBtn(tab === 'info')} aria-current={tab === 'info' ? 'page' : undefined}>
                  <UserIcon className="h-[18px] w-[18px]" /> Informasi Pribadi
                </button>
                <button type="button" onClick={() => changeTab('security')} className={tabBtn(tab === 'security')} aria-current={tab === 'security' ? 'page' : undefined}>
                  <KeyRound className="h-[18px] w-[18px]" /> Kata Sandi &amp; Keamanan
                </button>
                <button type="button" onClick={handleLogout} disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60">
                  {loggingOut ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <LogOut className="h-[18px] w-[18px]" />} Keluar
                </button>
              </nav>
            </aside>

            {/* ===== Kartu kanan: form ===== */}
            <form onSubmit={submit} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-extrabold text-[#0E1B3D]">{tab === 'info' ? 'Edit Informasi Profil' : 'Kata Sandi & Keamanan'}</h2>

              {error && <ErrorState message={error} />}
              {success && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> {success}
                </div>
              )}

              {tab === 'info' ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Nama Lengkap" icon={<UserIcon className="h-[18px] w-[18px]" />}>
                    <input type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputBase} />
                  </Field>
                  <Field label="Email" hint="Email tidak dapat diubah." icon={<Mail className="h-[18px] w-[18px]" />}>
                    <input type="email" value={user?.email ?? ''} disabled className={inputBase} />
                  </Field>
                  <Field label="No. HP" hint="Opsional" icon={<Phone className="h-[18px] w-[18px]" />}>
                    <input type="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812xxxxxxxx" className={inputBase} />
                  </Field>
                  <Field label="Peran" icon={<ShieldCheck className="h-[18px] w-[18px]" />}>
                    <input type="text" value={user ? roleLabel(user.role) : ''} disabled className={inputBase} />
                  </Field>
                </div>
              ) : (
                <div className="max-w-md space-y-5">
                  <Field label="Kata sandi baru" hint="Minimal 8 karakter. Kosongkan jika tidak ingin mengganti." icon={<KeyRound className="h-[18px] w-[18px]" />}>
                    <input type={showPw ? 'text' : 'password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={`${inputBase} pr-11`} />
                    <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600">
                      {showPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                    </button>
                  </Field>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button type="submit" disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#4A7CE0] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#4A7CE0]/30 transition hover:bg-[#2457C5] active:scale-95 disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? 'Menyimpan...' : tab === 'security' ? 'Perbarui Kata Sandi' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Section>
    </>
  );
}