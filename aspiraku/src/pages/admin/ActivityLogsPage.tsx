import { useState } from 'react';
import { History, Search } from 'lucide-react';
import { useApiList, useDebounced, type LaravelPage } from '@/hooks/useApiList';
import { EmptyState, ErrorState, LoadingState, Pagination, formatDateTime } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';

interface LogRow {
  id: number;
  activity: string;
  description: string | null;
  created_at: string;
  user?: { id: number; name: string } | null;
}

const ACTIVITY_LABELS: Record<string, string> = {
  login: 'Login',
  create_category: 'Buat Kategori',
  delete_category: 'Hapus Kategori',
  create_officer: 'Buat Petugas',
  toggle_officer: 'Ubah Status Petugas',
  create_complaint: 'Buat Pengaduan',
  assign_officer: 'Penugasan',
  change_status: 'Ubah Status',
  seed: 'Seeder',
};

export default function ActivityLogsPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);

  const query = { search: debouncedSearch || undefined, page };
  const { data, loading, error } = useApiList<LaravelPage<LogRow>>('/admin/activity-logs', query);

  return (
    <>
      <PageHeader icon={History} label="Audit sistem" title="Log Aktivitas" desc="Jejak aktivitas penting sistem (hanya baca).">
        
      </PageHeader>

      <Section>
      <div className="mt-6 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari aktivitas atau keterangan..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
        />
      </div>

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm anim-in">
        {loading ? (
          <LoadingState />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="Belum ada aktivitas" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Pengguna</th>
                  <th className="px-4 py-3">Aktivitas</th>
                  <th className="px-4 py-3 hidden md:table-cell">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(log.created_at)}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{log.user?.name ?? 'Sistem'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {ACTIVITY_LABELS[log.activity] ?? log.activity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{log.description ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.current_page} lastPage={data.last_page} onChange={setPage} />}
      </div>
      </Section>
    </>
  );
}
