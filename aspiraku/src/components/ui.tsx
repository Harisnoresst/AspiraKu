import { useEffect, type ReactNode } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Inbox, ShieldAlert, X } from 'lucide-react';

// ---- Logo / brand ----
export function Brand({ size = 'md', light = false }: { size?: 'md' | 'lg'; light?: boolean }) {
  const box = size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`${box} brand-grad flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md shadow-blue-300/40`}>
        <img
          src="/images/logo-aspiraku.png"
          alt="Logo Aspiraku"
          className="h-full w-full object-contain"
        />
      </span>
      <span className={`${size === 'lg' ? 'text-2xl' : 'text-xl'} font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Aspira<span className={light ? 'text-sky-200' : 'text-sky-600'}>ku</span>
      </span>
    </span>
  );
}

// ---- Badge status pengaduan (dipakai semua list) ----
const STATUS_STYLES: Record<string, string> = {
  menunggu: 'bg-amber-50 text-amber-700 border-amber-200',
  diverifikasi: 'bg-sky-50 text-sky-700 border-sky-200',
  diproses: 'bg-blue-50 text-blue-700 border-blue-200',
  selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ditolak: 'bg-red-50 text-red-700 border-red-200',
};
const DOT: Record<string, string> = { menunggu: 'bg-amber-500', diverifikasi: 'bg-sky-500', diproses: 'bg-indigo-500', selesai: 'bg-emerald-500', ditolak: 'bg-red-500' };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[status] ?? 'bg-slate-50 text-slate-600 border-slate-200'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[status] ?? 'bg-slate-400'}`} />
      {status}
    </span>
  );
}

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3 w-3" /> Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-500">Nonaktif</span>
  );
}

// ---- State UI ----
export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <div className="mt-6 space-y-3" role="status" aria-label={label}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
      </div>
      <div className="skeleton h-16 rounded-xl" />
      <div className="skeleton h-16 rounded-xl" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600"><Inbox className="h-7 w-7" /></div>
      <p className="mt-4 font-semibold text-slate-800">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="anim-pop flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

// ---- Form ----
export function FormField({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

// ---- Modal ----
export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="anim-pop relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl shadow-blue-900/20">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---- Pagination ----
export function Pagination({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (page: number) => void }) {
  if (lastPage <= 1) return null;
  const pages = Array.from({ length: lastPage }, (_, i) => i + 1).filter((p) => p === 1 || p === lastPage || Math.abs(p - page) <= 1);
  const nav = 'flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-sky-50 hover:text-sky-700';
  return (
    <nav className="mt-5 flex items-center justify-center gap-1" aria-label="Halaman">
      {page > 1 && <button onClick={() => onChange(page - 1)} className={nav}><ChevronLeft className="h-4 w-4" />Sebelumnya</button>}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="px-1 text-slate-400">…</span>}
          <button onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}
            className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold ${p === page ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'}`}>{p}</button>
        </span>
      ))}
      {page < lastPage && <button onClick={() => onChange(page + 1)} className={nav}>Selanjutnya<ChevronRight className="h-4 w-4" /></button>}
    </nav>
  );
}

// ---- Timestamp helper ----
export function formatDate(value?: string | null): string {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function formatDateTime(value?: string | null): string {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}