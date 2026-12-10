import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Pencil, Plus, Power, Search, UserCog } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useApiList, useDebounced, type LaravelPage } from '@/hooks/useApiList';
import { ActiveBadge, EmptyState, ErrorState, FormField, LoadingState, Modal, Pagination } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';

export interface Officer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  is_active: boolean;
}

export default function OfficersPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [page, setPage] = useState(1);

  const query = { search: debouncedSearch || undefined, page };
  const { data, loading, error, refresh } = useApiList<LaravelPage<Officer>>('/admin/officers', query);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Officer | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setPage(1), [debouncedSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', phone: '', password: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (o: Officer) => {
    setEditing(o);
    setForm({ name: o.name, email: o.email, phone: o.phone ?? '', password: '' });
    setFormError('');
    setModalOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/officers/${editing.id}`, form);
      } else {
        await api.post('/admin/officers', form);
      }
      setModalOpen(false);
      refresh();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (o: Officer) => {
    try {
      await api.patch(`/admin/officers/${o.id}/toggle-active`);
      refresh();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader icon={UserCog} label="Manajemen petugas" title="Kelola Petugas" desc="Buat dan kelola akun petugas penangan pengaduan.">
        <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#27407A] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#EEF5FF] active:scale-[0.98]"><Plus className="h-4 w-4" /> Tambah Petugas</button>
      </PageHeader>

      <Section>
      <div className="mt-6 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau email..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
        />
      </div>

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm anim-in">
        {loading ? (
          <LoadingState />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="Tidak ada petugas" description="Tambahkan petugas pertama Anda." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3 hidden md:table-cell">Email</th>
                  <th className="px-4 py-3 hidden md:table-cell">No. HP</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-medium text-slate-900">{o.name}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{o.email}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{o.phone ?? '-'}</td>
                    <td className="px-4 py-3"><ActiveBadge isActive={o.is_active} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(o)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-sky-600 transition" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => toggleActive(o)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-amber-600 transition" title={o.is_active ? 'Nonaktifkan' : 'Aktifkan'}>
                          <Power className="h-4 w-4" />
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

      <Modal open={modalOpen} title={editing ? 'Edit Petugas' : 'Tambah Petugas'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          {formError && <ErrorState message={formError} />}
          <FormField label="Nama lengkap">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          </FormField>
          <FormField label="Email">
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          </FormField>
          <FormField label="No. HP" hint="Opsional">
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          </FormField>
          <FormField label={editing ? 'Password baru' : 'Password'} hint={editing ? 'Kosongkan jika tidak diganti' : 'Minimal 8 karakter'}>
            <div className="relative">
              <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required={!editing}
                minLength={8}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
              />
            </div>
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
