import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, FileText, LayoutDashboard, Loader2, PlusCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useApiList } from '@/hooks/useApiList';
import { EmptyState, ErrorState, LoadingState, StatusBadge, formatDate } from '@/components/ui';
import { CountUp, PageHeader, Reveal, Section } from '@/components/fx';
import type { Complaint } from '@/pages/pelapor/ComplaintsPage';

interface DashboardData { total: number; by_status: Record<string, number>; recent: Complaint[] }

const CARDS = [
  { key: 'menunggu', label: 'Menunggu', icon: <Clock className="h-5 w-5" />, chip: 'bg-amber-50 text-amber-600 border-amber-200' },
  { key: 'diverifikasi', label: 'Diverifikasi', icon: <ShieldCheck className="h-5 w-5" />, chip: 'bg-sky-50 text-sky-600 border-sky-200' },
  { key: 'diproses', label: 'Diproses', icon: <Loader2 className="h-5 w-5" />, chip: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
  { key: 'selesai', label: 'Selesai', icon: <CheckCircle2 className="h-5 w-5" />, chip: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
];
const BAR: Record<string, string> = { menunggu: 'bg-amber-400', diverifikasi: 'bg-sky-500', diproses: 'bg-indigo-500', selesai: 'bg-emerald-500', ditolak: 'bg-red-400' };

interface Props { endpoint: string; base: string; eyebrow: string; title?: string; subtitle: string; emptyTitle: string; emptyDesc: string; canCreate?: boolean }

export default function ComplaintDashboard({ endpoint, base, eyebrow, title, subtitle, emptyTitle, emptyDesc, canCreate }: Props) {
  const { user } = useAuth();
  const { data, loading, error } = useApiList<DashboardData>(endpoint, {});
  const first = user?.name.split(' ')[0] ?? '';

  return (
    <>
      <PageHeader icon={LayoutDashboard} label={eyebrow} title={title ?? `Halo, ${first}`} desc={subtitle}>
        {canCreate && (
          <Link to={`${base}/pengaduan/buat`} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#27407A] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#EEF5FF] active:scale-[0.98]">
            <PlusCircle className="h-4 w-4" /> Buat pengaduan baru
          </Link>
        )}
        <Link to={`${base}/pengaduan`} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]">
          Lihat semua <ArrowRight className="h-4 w-4" />
        </Link>
      </PageHeader>

      <Section>
        {error && <ErrorState message={error} />}
        {loading ? <LoadingState /> : data ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {CARDS.map((c, i) => (
                <Reveal key={c.key} delay={i * 70} className="card-lift rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${c.chip}`}>{c.icon}</span>
                  <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900"><CountUp value={data.by_status[c.key] ?? 0} /></p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">{c.label}</p>
                </Reveal>
              ))}
            </div>

            <Reveal className="mt-9 flex items-end justify-between">
              <div><h2 className="text-lg font-extrabold text-slate-900">Pengaduan terbaru</h2><p className="text-sm text-slate-500">Total <CountUp value={data.total} /> pengaduan tercatat.</p></div>
              <Link to={`${base}/pengaduan`} className="group flex items-center gap-1 text-sm font-bold text-sky-600 hover:text-sky-700">
                Lihat semua <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            </Reveal>

            {data.recent.length === 0 ? (
              <Reveal className="mt-4 rounded-3xl border border-slate-200 bg-white shadow-sm">
                <EmptyState title={emptyTitle} description={emptyDesc} />
                {canCreate && (
                  <div className="flex justify-center pb-8">
                    <Link to={`${base}/pengaduan/buat`} className="flex items-center gap-2 rounded-full bg-sky-600 px-6 py-3 text-sm font-bold text-white hover:bg-sky-700"><FileText className="h-4 w-4" /> Buat pengaduan</Link>
                  </div>
                )}
              </Reveal>
            ) : (
              <div className="mt-4 space-y-3">
                {data.recent.map((c, i) => (
                  <Reveal key={c.id} delay={i * 60}>
                    <Link to={`${base}/pengaduan/${c.id}`} className="card-lift group relative block overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 pl-6 shadow-sm">
                      <span className={`absolute inset-y-0 left-0 w-1.5 transition-all duration-300 group-hover:w-2.5 ${BAR[c.status] ?? 'bg-slate-300'}`} />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-400">{c.ticket_number}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">{c.title}</p>
                          <p className="mt-0.5 text-sm text-slate-500">{c.category?.name ?? '-'} · {formatDate(c.created_at)}</p>
                        </div>
                        <ArrowRight className="h-5 w-5 shrink-0 -translate-x-1 text-slate-300 transition group-hover:translate-x-0 group-hover:text-sky-600" />
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}
          </>
        ) : null}
      </Section>
    </>
  );
}
