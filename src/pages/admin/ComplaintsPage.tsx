import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardList, Search } from 'lucide-react';
import { useApiList, useDebounced, type LaravelPage } from '@/hooks/useApiList';
import { EmptyState, ErrorState, LoadingState, Pagination, StatusBadge, formatDate } from '@/components/ui';
import { FilterChips, PageHeader, Section } from '@/components/fx';
import type { CategoryOption, Complaint } from '@/pages/pelapor/ComplaintsPage';
import type { Officer } from '@/pages/admin/OfficersPage';

const STATUS_OPTIONS = ['menunggu', 'diverifikasi', 'diproses', 'selesai', 'ditolak'];

export default function ComplaintsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [officerId, setOfficerId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounced(search);
  useEffect(() => setPage(1), [debouncedSearch, status, categoryId, officerId, dateFrom, dateTo]);

  const { data: categories } = useApiList<LaravelPage<CategoryOption>>('/public/categories', { per_page: 100 });
  const { data: officers } = useApiList<LaravelPage<Officer>>('/admin/officers', { per_page: 100 });

  const query = {
    search: debouncedSearch || undefined,
    status: status || undefined,
    category_id: categoryId || undefined,
    officer_id: officerId || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    page,
  };
  const { data, loading, error } = useApiList<LaravelPage<Complaint>>('/admin/complaints', query);

  return (
    <>
      <PageHeader icon={ClipboardList} label="Semua laporan" title="Semua Pengaduan" desc="Seluruh pengaduan dari semua pelapor.">
        
      </PageHeader>

      <Section>
      <div className="mt-6"><FilterChips options={STATUS_OPTIONS} value={status} onChange={setStatus} /></div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, tiket, isi..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
        </div>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition">
          <option value="">Semua kategori</option>
          {categories?.data.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={officerId} onChange={(e) => setOfficerId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition">
          <option value="">Semua petugas</option>
          {officers?.data.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="Dari tanggal" className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition" />
          <span className="text-slate-400">–</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="Sampai tanggal" className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition" />
        </div>
      </div>

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm anim-in">
        {loading ? (
          <LoadingState />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="Tidak ada pengaduan" description="Ubah filter atau kata kunci pencarian." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.data.map((c) => (
              <li key={c.id}>
                <Link to={`/admin/pengaduan/${c.id}`} className="group flex items-center gap-4 px-5 py-4 transition-all hover:bg-sky-50/70 hover:pl-7">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">{c.ticket_number}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-1 truncate font-medium text-slate-900">{c.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {(c as { user?: { name?: string } }).user?.name ?? '-'} · {c.category?.name ?? '-'} · {formatDate(c.created_at)}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-600" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={data.current_page} lastPage={data.last_page} onChange={setPage} />}
      </div>
      </Section>
    </>
  );
}
