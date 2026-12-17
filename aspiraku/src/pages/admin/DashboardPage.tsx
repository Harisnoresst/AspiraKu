import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertCircle, ArrowRight, BarChart3, CheckCircle2, ClipboardList, FileText, LayoutDashboard, UserCog, Users } from 'lucide-react';
import { useApiList } from '@/hooks/useApiList';
import { ErrorState, LoadingState, formatDateTime } from '@/components/ui';
import { CountUp, PageHeader, Reveal, Section } from '@/components/fx';

interface DashboardData {
  total_complaints: number;
  total_officers: number;
  total_reporters: number;
  unassigned: number;
  by_status: Record<string, number>;
  by_category: Record<string, number>;
  monthly: Record<string, number>;
  recent_logs: { id: number; activity: string; description: string | null; created_at: string; user?: { name: string } | null }[];
}

const QUICK = [
  { to: '/admin/pengaduan', t: 'Semua Pengaduan', d: 'Tinjau & verifikasi laporan masuk', icon: FileText, tone: 'bg-sky-50 text-sky-700' },
  { to: '/admin/penugasan', t: 'Penugasan', d: 'Tugaskan petugas ke pengaduan', icon: ClipboardList, tone: 'bg-amber-50 text-amber-700' },
  { to: '/admin/statistik', t: 'Statistik', d: 'Grafik status, kategori & tren', icon: BarChart3, tone: 'bg-indigo-50 text-indigo-700' },
];

export default function DashboardPage() {
  const { data, loading, error } = useApiList<DashboardData>('/admin/dashboard', {});
  const [activeBar, setActiveBar] = useState<string | null>(null);

  const cards = data ? [
    { label: 'Total Pengaduan', value: data.total_complaints, icon: ClipboardList, color: 'bg-sky-50 text-sky-700 border-sky-200' },
    { label: 'Belum Ditugaskan', value: data.unassigned, icon: AlertCircle, color: 'bg-amber-50 text-amber-700 border-amber-200' },
    { label: 'Petugas', value: data.total_officers, icon: UserCog, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Pelapor', value: data.total_reporters, icon: Users, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  ] : [];

  return (
    <>
      <PageHeader icon={LayoutDashboard} label="Pusat kendali" title="Dashboard Admin" desc="Ringkasan seluruh pengaduan dan aktivitas sistem secara real-time." />

      <Section>
        {error && <ErrorState message={error} />}
        {loading ? <LoadingState /> : data ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {cards.map((c, i) => (
                <Reveal key={c.label} delay={i * 70} className="card-lift rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${c.color}`}><c.icon className="h-5 w-5" /></span>
                  <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900"><CountUp value={c.value} /></p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">{c.label}</p>
                </Reveal>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {QUICK.map((q, i) => (
                <Reveal key={q.to} delay={i * 60}>
                  <Link to={q.to} className="card-lift group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${q.tone}`}><q.icon className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900">{q.t}</p>
                      <p className="truncate text-xs text-slate-500">{q.d}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-600" />
                  </Link>
                </Reveal>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Reveal className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Pengaduan 6 Bulan Terakhir</h2>
                <p className="mt-1 text-xs text-slate-500">Arahkan kursor ke batang untuk melihat jumlahnya.</p>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Object.entries(data.monthly).map(([month, total]) => ({ month, total }))} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E3EAF6" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip cursor={{ fill: 'rgba(74,124,224,.08)' }} />
                      <Bar dataKey="total" name="Pengaduan" fill="#4A7CE0" radius={[8, 8, 0, 0]} animationDuration={900} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Reveal>

              <Reveal delay={80} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Pengaduan per Kategori</h2>
                <p className="mt-1 text-xs text-slate-500">Klik kategori untuk menyorot.</p>
                {Object.keys(data.by_category).length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">Belum ada data.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {Object.entries(data.by_category).map(([name, total]) => {
                      const max = Math.max(1, ...Object.values(data.by_category));
                      const on = activeBar === name;
                      return (
                        <li key={name}>
                          <button type="button" onClick={() => setActiveBar(on ? null : name)} className={`block w-full rounded-xl px-3 py-2 text-left transition ${on ? 'bg-sky-50 ring-1 ring-sky-200' : 'hover:bg-slate-50'}`}>
                            <div className="flex items-center justify-between text-sm">
                              <span className={`truncate ${on ? 'font-bold text-sky-700' : 'text-slate-700'}`}>{name}</span>
                              <span className="ml-2 font-bold text-slate-900"><CountUp value={total} /></span>
                            </div>
                            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                              <div className={`h-full rounded-full transition-all duration-700 ${on ? 'bg-sky-700' : 'bg-sky-600'}`} style={{ width: `${(total / max) * 100}%` }} />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Reveal>
            </div>

            <Reveal className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Aktivitas Terbaru</h2>
                <Link to="/admin/aktivitas" className="group flex items-center gap-1 text-sm font-bold text-sky-600 hover:text-sky-700">Lihat semua <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
              </div>
              <ul className="mt-3 divide-y divide-slate-100">
                {data.recent_logs.map((log) => (
                  <li key={log.id} className="flex items-start gap-3 rounded-xl px-2 py-3 text-sm transition hover:bg-slate-50">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600"><CheckCircle2 className="h-4 w-4" /></span>
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">{log.user?.name ?? 'Sistem'}</span>
                      <span className="text-slate-500"> — {log.description}</span>
                      <span className="block text-xs text-slate-400">{formatDateTime(log.created_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        ) : null}
      </Section>
    </>
  );
}
