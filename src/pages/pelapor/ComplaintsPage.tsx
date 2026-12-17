import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, FileText, Plus, Search, X } from 'lucide-react';
import { useApiList, useDebounced, type LaravelPage } from '@/hooks/useApiList';
import { EmptyState, ErrorState, LoadingState, Pagination, StatusBadge, formatDate } from '@/components/ui';
import { FilterChips, PageHeader, Section } from '@/components/fx';

export interface Complaint {
  id: number;
  ticket_number: string;
  title: string;
  description: string;
  location: string;
  status: string;
  created_at: string;
  category?: { id: number; name: string } | null;
}

export interface CategoryOption {
  id: number;
  name: string;
}

const STATUS_OPTIONS = ['menunggu', 'diverifikasi', 'diproses', 'selesai', 'ditolak'];

export default function ComplaintsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounced(search);
  useEffect(() => setPage(1), [debouncedSearch, status, categoryId, dateFrom, dateTo]);

  const { data: categories } = useApiList<LaravelPage<CategoryOption>>('/public/categories', { per_page: 100 });

  const hasFilter = Boolean(search || status || categoryId || dateFrom || dateTo);
  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setCategoryId('');
    setDateFrom('');
    setDateTo('');
  };

  const query = {
    search: debouncedSearch || undefined,
    status: status || undefined,
    category_id: categoryId || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    page,
  };
  const { data, loading, error } = useApiList<LaravelPage<Complaint>>('/pelapor/complaints', query);

  return (
    <>
      <PageHeader icon={FileText} label="Pengaduan Anda" title="Pengaduan Saya" desc="Semua pengaduan yang pernah Anda buat.">
        <Link
          to="/pelapor/pengaduan/buat"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#27407A] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#EEF5FF] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> Buat Pengaduan
        </Link>
      </PageHeader>

      <Section>
        {/* Status chips */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FilterChips options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          {hasFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>

        {/* Toolbar pencarian & filter minimalis */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm">
          {/* Cari */}
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, tiket, isi..."
              className="h-9 w-full rounded-xl bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          {/* Kategori */}
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-label="Filter kategori"
            className="h-9 w-full rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 text-xs font-medium text-slate-700 transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/40 sm:w-44"
          >
            <option value="">Semua kategori</option>
            {categories?.data.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Rentang tanggal dalam satu grup ringkas */}
          <div className="flex h-9 w-full items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 transition focus-within:border-sky-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-500/40 sm:w-auto">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="Dari tanggal"
              aria-label="Dari tanggal"
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 focus:outline-none sm:w-[122px] sm:flex-none"
            />
            <span className="shrink-0 text-xs text-slate-400">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="Sampai tanggal"
              aria-label="Sampai tanggal"
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 focus:outline-none sm:w-[122px] sm:flex-none"
            />
          </div>
        </div>

        {error && <div className="mt-4"><ErrorState message={error} /></div>}

        <div className="anim-in mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <LoadingState />
          ) : !data || data.data.length === 0 ? (
            <EmptyState title="Tidak ada pengaduan" description="Ubah filter/pencarian atau buat pengaduan baru." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.data.map((c) => (
                <li key={c.id}>
                  <Link to={`/pelapor/pengaduan/${c.id}`} className="group flex items-center gap-4 px-5 py-4 transition-all hover:bg-sky-50/70 hover:pl-7">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-slate-400">{c.ticket_number}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="mt-1 truncate font-medium text-slate-900">{c.title}</p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {c.category?.name ?? '-'} · {formatDate(c.created_at)}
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