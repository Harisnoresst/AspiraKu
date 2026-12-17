import { useEffect, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, ClipboardList, Loader2, Timer } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/ui';
import { CountUp, PageHeader, Reveal, Section } from '@/components/fx';

interface StatisticsData {
  by_status: Record<string, number>;
  by_category: Record<string, number>;
  monthly: Record<string, number>;
  by_officer: Record<string, number>;
  avg_hours_to_done: number;
}

const STATUS_COLORS: Record<string, string> = {
  menunggu: '#f59e0b',
  diverifikasi: '#78A3F8',
  diproses: '#6366F1',
  selesai: '#10b981',
  ditolak: '#ef4444',
};

export default function StatisticsPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [data, setData] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get<StatisticsData>('/admin/statistics', {
        params: { date_from: dateFrom || undefined, date_to: dateTo || undefined },
      })
      .then((res) => setData(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo]);

  const statusData = Object.entries(data?.by_status ?? {}).map(([name, value]) => ({ name, value }));
  const monthlyData = Object.entries(data?.monthly ?? {}).map(([month, total]) => ({ month, total }));
  const officerData = Object.entries(data?.by_officer ?? {}).map(([name, total]) => ({ name, total }));

  const total = Object.values(data?.by_status ?? {}).reduce((a, b) => a + b, 0);
  const done = data?.by_status?.selesai ?? 0;
  const inProgress = (data?.by_status?.diproses ?? 0) + (data?.by_status?.diverifikasi ?? 0);
  const kpis = [
    { label: 'Total Pengaduan', value: total, icon: ClipboardList, tone: 'bg-sky-50 text-sky-700 border-sky-200', suffix: '' },
    { label: 'Sedang Ditangani', value: inProgress, icon: Loader2, tone: 'bg-indigo-50 text-indigo-700 border-indigo-200', suffix: '' },
    { label: 'Selesai', value: done, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700 border-emerald-200', suffix: '' },
    { label: 'Rata-rata Penyelesaian', value: data?.avg_hours_to_done ?? 0, icon: Timer, tone: 'bg-amber-50 text-amber-700 border-amber-200', suffix: ' jam' },
  ];
  const dateCls = 'rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#9FC1FF]';

  return (
    <>
      <PageHeader icon={BarChart3} label="Analitik" title="Statistik" desc="Agregasi pengaduan berdasarkan status, kategori, waktu, dan petugas.">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/5 p-2 backdrop-blur">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="Dari tanggal" className={dateCls} />
          <span className="text-sm text-blue-100/70">s/d</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="Sampai tanggal" className={dateCls} />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(''); setDateTo(''); }} className="rounded-xl px-3 py-2 text-sm font-bold text-[#C5DAFF] hover:bg-white/10">Reset</button>
          )}
        </div>
      </PageHeader>

      <Section>
      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      {loading ? (
        <LoadingState />
      ) : data ? (
        <>
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {kpis.map((k, i) => (
            <Reveal key={k.label} delay={i * 70} className="card-lift rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${k.tone}`}><k.icon className="h-5 w-5" /></span>
              <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900"><CountUp value={k.value} format={(n) => (k.suffix ? n.toFixed(1) : Math.round(n).toLocaleString('id-ID')) + k.suffix} /></p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">{k.label}</p>
            </Reveal>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Donut status */}
          <div className="card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm anim-in">
            <h2 className="font-semibold text-slate-900">Per Status</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Line bulanan */}
          <div className="card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm anim-in">
            <h2 className="font-semibold text-slate-900">Tren Bulanan</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EAF6" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" name="Pengaduan" stroke="#4A7CE0" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bar per petugas */}
          <div className="card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm anim-in lg:col-span-2">
            <h2 className="font-semibold text-slate-900">Penanganan per Petugas (penugasan aktif)</h2>
            {officerData.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Belum ada penugasan.</p>
            ) : (
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={officerData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3EAF6" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="total" name="Ditangani" fill="#4A7CE0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Per kategori (bar horizontal sederhana) */}
          <div className="card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm anim-in lg:col-span-2">
            <h2 className="font-semibold text-slate-900">Per Kategori</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {Object.entries(data.by_category).map(([name, total]) => {
                const max = Math.max(1, ...Object.values(data.by_category));
                return (
                  <li key={name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate text-slate-700">{name}</span>
                      <span className="ml-2 font-semibold text-slate-900">{total}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-sky-600" style={{ width: `${(total / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        </>
      ) : null}
      </Section>
    </>
  );
}
