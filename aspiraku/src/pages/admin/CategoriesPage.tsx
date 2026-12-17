import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Power, Search, Tag, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useApiList, useDebounced, type LaravelPage } from '@/hooks/useApiList';
import { ActiveBadge, EmptyState, ErrorState, FormField, LoadingState, Modal, Pagination } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';

export interface Category {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
}

export default function CategoriesPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);

  const query = { search: debouncedSearch || undefined, page };
  const { data, loading, error, refresh } = useApiList<LaravelPage<Category>>('/admin/categories', query);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setPage(1), [debouncedSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({ name: c.name, description: c.description ?? '' });
    setFormError('');
    setModalOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing.id}`, form);
      } else {
        await api.post('/admin/categories', form);
      }
      setModalOpen(false);
      refresh();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: Category) => {
    try {
      await api.patch(`/admin/categories/${c.id}/toggle-active`);
      refresh();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  };

  const destroy = async (c: Category) => {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${c.id}`);
      refresh();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader icon={Tag} label="Master data" title="Kategori Laporan" desc="Kelola kategori pengaduan.">
        <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#27407A] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#EEF5FF] active:scale-[0.98]"><Plus className="h-4 w-4" /> Tambah Kategori</button>
      </PageHeader>

      <Section>
      <div className="mt-6 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kategori..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
        />
      </div>

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm anim-in">
        {loading ? (
          <LoadingState />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="Tidak ada kategori" description="Coba ubah kata kunci pencarian atau tambah kategori baru." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3 hidden md:table-cell">Deskripsi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell max-w-xs truncate">{c.description ?? '-'}</td>
                    <td className="px-4 py-3"><ActiveBadge isActive={c.is_active} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(c)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-sky-600 transition" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => toggleActive(c)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-amber-600 transition" title={c.is_active ? 'Nonaktifkan' : 'Aktifkan'}>
                          <Power className="h-4 w-4" />
                        </button>
                        <button onClick={() => destroy(c)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-red-600 transition" title="Hapus">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.current_page} lastPage={data.last_page} onChange={setPage} />}
      </div>

      <Modal open={modalOpen} title={editing ? 'Edit Kategori' : 'Tambah Kategori'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          {formError && <ErrorState message={formError} />}
          <FormField label="Nama kategori">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          </FormField>
          <FormField label="Deskripsi" hint="Opsional">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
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
