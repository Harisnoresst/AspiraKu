import { useEffect, useState, type FormEvent } from 'react';
import { ClipboardList, Plus, RefreshCw, Search } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useApiList, useDebounced, type LaravelPage } from '@/hooks/useApiList';
import { ActiveBadge, EmptyState, ErrorState, FormField, LoadingState, Modal, Pagination, formatDate } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';
import type { Officer } from '@/pages/admin/OfficersPage';
import type { Complaint } from '@/pages/pelapor/ComplaintsPage';

interface AssignmentRow {
  id: number;
  is_active: boolean;
  assigned_at: string;
  ended_at: string | null;
  notes: string | null;
  complaint: Complaint & { category?: { id: number; name: string } | null };
  officer: { id: number; name: string; email: string };
}

export default function AssignmentsPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);
  const [showInactive, setShowInactive] = useState(false);

  const query = { search: debouncedSearch || undefined, is_active: showInactive ? undefined : 1, page };
  const { data, loading, error, refresh } = useApiList<LaravelPage<AssignmentRow>>('/admin/assignments', query);
  const { data: officers } = useApiList<LaravelPage<Officer>>('/admin/officers', { per_page: 100 });
  const { data: complaints } = useApiList<LaravelPage<Complaint>>('/admin/complaints', { per_page: 100 });

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ complaint_id: '', officer_id: '', notes: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setPage(1), [debouncedSearch, showInactive]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/admin/assignments', form);
      setModalOpen(false);
      setForm({ complaint_id: '', officer_id: '', notes: '' });
      refresh();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader icon={ClipboardList} label="Penugasan" title="Penugasan" desc="Tugaskan petugas menangani pengaduan. Satu pengaduan = satu penugasan aktif.">
        <button onClick={() => setModalOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#27407A] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#EEF5FF] active:scale-[0.98]"><Plus className="h-4 w-4" /> Tugaskan Petugas</button>
      </PageHeader>

      <Section>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, tiket, atau petugas..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
        </div>
        <button
          onClick={() => setShowInactive((v) => !v)}
          className="flex items-center gap-2 self-start rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
        >
          <RefreshCw className="h-4 w-4" /> {showInactive ? 'Sembunyikan riwayat nonaktif' : 'Tampilkan semua (termasuk nonaktif)'}
        </button>
      </div>

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm anim-in">
        {loading ? (
          <LoadingState />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="Belum ada penugasan" description="Tugaskan petugas untuk menangani pengaduan." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Pengaduan</th>
                  <th className="px-4 py-3">Petugas</th>
                  <th className="px-4 py-3 hidden md:table-cell">Catatan</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-slate-400">{a.complaint?.ticket_number}</p>
                      <p className="mt-0.5 max-w-xs truncate font-medium text-slate-900">{a.complaint?.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{a.officer?.name}</p>
                      <p className="text-xs text-slate-500">{formatDate(a.assigned_at)}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell max-w-xs truncate">{a.notes ?? '-'}</td>
                    <td className="px-4 py-3"><ActiveBadge isActive={a.is_active} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.current_page} lastPage={data.last_page} onChange={setPage} />}
      </div>

      <Modal open={modalOpen} title="Tugaskan Petugas" onClose={() => setModalOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          {formError && <ErrorState message={formError} />}
          <FormField label="Pengaduan">
            <select
              required
              value={form.complaint_id}
              onChange={(e) => setForm((f) => ({ ...f, complaint_id: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            >
              <option value="">Pilih pengaduan...</option>
              {complaints?.data
                .filter((c) => c.status !== 'selesai' && c.status !== 'ditolak')
                .map((c) => (
                  <option key={c.id} value={c.id}>{c.ticket_number} — {c.title}</option>
                ))}
            </select>
          </FormField>
          <FormField label="Petugas">
            <select
              required
              value={form.officer_id}
              onChange={(e) => setForm((f) => ({ ...f, officer_id: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            >
              <option value="">Pilih petugas...</option>
              {officers?.data.filter((o) => o.is_active).map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Catatan" hint="Opsional">
            <textarea
              rows={3}
              maxLength={1000}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
              Batal
            </button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
      </Section>
    </>
  );
}
