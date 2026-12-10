import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, FileText, History, MapPin, Paperclip, Pencil, UserPlus } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useApiList, type LaravelPage } from '@/hooks/useApiList';
import { ErrorState, LoadingState, Modal, StatusBadge, formatDate, formatDateTime } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';
import type { Complaint } from '@/pages/pelapor/ComplaintsPage';
import type { Officer } from '@/pages/admin/OfficersPage';

interface Evidence {
  id: number;
  file_name: string;
  file_type: string;
  uploaded_at: string;
}

interface AssignmentRow {
  id: number;
  is_active: boolean;
  assigned_at: string;
  ended_at: string | null;
  notes: string | null;
  officer: { id: number; name: string; email: string } | null;
  assigner: { id: number; name: string } | null;
}

interface FullComplaint extends Complaint {
  user?: { id: number; name: string; email: string } | null;
  evidences?: Evidence[];
  assignments?: AssignmentRow[];
}

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<FullComplaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { data: officers } = useApiList<LaravelPage<Officer>>('/admin/officers', { per_page: 100 });

  const [modalOpen, setModalOpen] = useState(false);
  const [officerId, setOfficerId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    api
      .get(`/admin/complaints/${id}`)
      .then((res) => setComplaint(res.data.complaint))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const submitAssignment = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/admin/assignments', { complaint_id: id, officer_id: officerId, notes: notes || undefined });
      setModalOpen(false);
      setOfficerId('');
      setNotes('');
      load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Section><LoadingState /></Section>;
  if (error) return <Section><ErrorState message={error} /></Section>;
  if (!complaint) return <Section><ErrorState message="Pengaduan tidak ditemukan." /></Section>;

  const activeAssignment = complaint.assignments?.find((a) => a.is_active);
  const canAssign = complaint.status !== 'selesai' && complaint.status !== 'ditolak';

  return (
    <>
      <PageHeader icon={FileText} label="Detail pengaduan" title="Detail Pengaduan" desc={`Tiket ${complaint.ticket_number} · ${complaint.category?.name ?? 'Tanpa kategori'}`}>
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]"><ArrowLeft className="h-4 w-4" /> Kembali</button>
      </PageHeader>

      <Section>
    <div className="max-w-3xl">
      <div className="mt-4 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-sm text-slate-500">{complaint.ticket_number}</span>
          <StatusBadge status={complaint.status} />
        </div>
        <h2 className="mt-2 text-xl font-bold text-slate-900 leading-snug">{complaint.title}</h2>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
          <span>Pelapor: <strong className="font-medium text-slate-700">{complaint.user?.name ?? '-'}</strong> ({complaint.user?.email ?? '-'})</span>
          <span>Kategori: {complaint.category?.name ?? '-'}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {complaint.location}</span>
          <span>{formatDateTime(complaint.created_at)}</span>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">{complaint.description}</p>
      </div>

      {/* Penugasan */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <ClipboardList className="h-4 w-4 text-sky-600" /> Penugasan
          </h2>
          {canAssign && (
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition"
            >
              <UserPlus className="h-4 w-4" /> {activeAssignment ? 'Ganti Petugas' : 'Tugaskan'}
            </button>
          )}
        </div>
        {activeAssignment ? (
          <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
            <p className="font-medium text-slate-900">{activeAssignment.officer?.name}</p>
            <p className="text-slate-500">Ditugaskan oleh {activeAssignment.assigner?.name ?? '-'} · {formatDate(activeAssignment.assigned_at)}</p>
            {activeAssignment.notes && <p className="mt-1 text-slate-600">"{activeAssignment.notes}"</p>}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">Belum ada petugas yang ditugaskan.</p>
        )}
        {/* riwayat penugasan lama */}
        {complaint.assignments && complaint.assignments.length > 1 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Riwayat penugasan lama</p>
            <ul className="mt-2 space-y-2">
              {complaint.assignments.filter((a) => !a.is_active).map((a) => (
                <li key={a.id} className="rounded-lg bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
                  {a.officer?.name ?? '-'} · {formatDate(a.assigned_at)} s/d {formatDate(a.ended_at)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bukti */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <Paperclip className="h-4 w-4 text-sky-600" /> Bukti ({complaint.evidences?.length ?? 0})
        </h2>
        {(complaint.evidences?.length ?? 0) === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Tidak ada bukti.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {complaint.evidences!.map((ev) => (
              <li key={ev.id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700">
                <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">{ev.file_name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Riwayat status dari sisi admin (baca-saja) */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <History className="h-4 w-4 text-sky-600" /> Riwayat &amp; Tindak Lanjut
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Detail penanganan (verifikasi, tindak lanjut, status) dilakukan petugas pada halaman petugas.{' '}
          {complaint.status !== 'menunggu' && (
            <Link to="/admin/penugasan" className="font-medium text-sky-600 hover:text-sky-700">Lihat penugasan</Link>
          )}
        </p>
      </div>

      <Modal open={modalOpen} title={activeAssignment ? 'Ganti Petugas' : 'Tugaskan Petugas'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submitAssignment} className="space-y-4">
          {formError && <ErrorState message={formError} />}
          <p className="text-sm text-slate-500">
            {activeAssignment
              ? 'Penugasan lama akan diakhiri (tercatat di riwayat), lalu petugas baru ditetapkan.'
              : 'Pilih petugas untuk menangani pengaduan ini.'}
          </p>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Petugas</label>
            <select
              required
              value={officerId}
              onChange={(e) => setOfficerId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            >
              <option value="">Pilih petugas...</option>
              {officers?.data.filter((o) => o.is_active).map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Catatan <span className="text-slate-400">(opsional)</span></label>
            <textarea
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
              Batal
            </button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-60">
              <Pencil className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
      </Section>
    </>
  );
}
