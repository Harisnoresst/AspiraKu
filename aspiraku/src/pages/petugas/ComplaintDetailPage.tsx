import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileText, History, MapPin, MessageSquare, Paperclip, XCircle } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { ErrorState, LoadingState, StatusBadge, formatDateTime } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';
import type { Complaint } from '@/pages/pelapor/ComplaintsPage';

interface Evidence {
  id: number;
  file_name: string;
  file_type: string;
  uploaded_at: string;
}

interface HistoryItem {
  id: number;
  old_status: string | null;
  new_status: string;
  notes: string | null;
  created_at: string;
  user: { id: number; name: string } | null;
}

interface FollowUpItem {
  id: number;
  description: string;
  created_at: string;
  user: { id: number; name: string } | null;
}

interface FullComplaint extends Complaint {
  user?: { id: number; name: string } | null;
  evidences?: Evidence[];
}

// transisi yang tersedia per status saat ini
const NEXT_ACTIONS: Record<string, { status: string; label: string; needNotes: boolean; notesLabel: string }[]> = {
  menunggu: [
    { status: 'diverifikasi', label: 'Verifikasi', needNotes: false, notesLabel: '' },
    { status: 'ditolak', label: 'Tolak', needNotes: true, notesLabel: 'Alasan penolakan' },
  ],
  diverifikasi: [
    { status: 'diproses', label: 'Proses', needNotes: false, notesLabel: '' },
  ],
  diproses: [
    { status: 'selesai', label: 'Selesaikan', needNotes: true, notesLabel: 'Hasil penyelesaian' },
  ],
};

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [complaint, setComplaint] = useState<FullComplaint | null>(null);
  const [histories, setHistories] = useState<HistoryItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [followUpText, setFollowUpText] = useState('');
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [actionStatus, setActionStatus] = useState('');
  const [actionNotes, setActionNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api.get(`/petugas/complaints/${id}`),
      api.get(`/petugas/complaints/${id}/histories`),
      api.get(`/petugas/complaints/${id}/follow-ups`),
    ])
      .then(([c, h, f]) => {
        setComplaint(c.data.complaint);
        setHistories(h.data.histories);
        setFollowUps(f.data.follow_ups);
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const submitFollowUp = async (e: FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSubmittingFollowUp(true);
    try {
      await api.post(`/petugas/complaints/${id}/follow-ups`, { description: followUpText });
      setFollowUpText('');
      load();
    } catch (err) {
      setActionError(apiErrorMessage(err));
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  const submitStatus = async (e: FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSubmittingAction(true);
    try {
      await api.patch(`/petugas/complaints/${id}/status`, { status: actionStatus, notes: actionNotes });
      setActionStatus('');
      setActionNotes('');
      load();
    } catch (err) {
      setActionError(apiErrorMessage(err));
    } finally {
      setSubmittingAction(false);
    }
  };

  const submitVerify = async () => {
    setActionError('');
    setSubmittingAction(true);
    try {
      await api.post(`/petugas/complaints/${id}/verify`, {});
      load();
    } catch (err) {
      setActionError(apiErrorMessage(err));
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) return <Section><LoadingState /></Section>;
  if (error) return <Section><ErrorState message={error} /></Section>;
  if (!complaint) return <Section><ErrorState message="Pengaduan tidak ditemukan." /></Section>;

  const actions = NEXT_ACTIONS[complaint.status] ?? [];
  const selectedAction = actions.find((a) => a.status === actionStatus);

  return (
    <>
      <PageHeader icon={FileText} label="Detail pengaduan" title="Detail Pengaduan" desc={`Tiket ${complaint.ticket_number} · ${complaint.category?.name ?? 'Tanpa kategori'}`}>
        <Link to="/petugas/pengaduan" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]"><ArrowLeft className="h-4 w-4" /> Kembali ke daftar</Link>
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
          <span>Pelapor: <strong className="font-medium text-slate-700">{complaint.user?.name ?? '-'}</strong></span>
          <span>Kategori: {complaint.category?.name ?? '-'}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {complaint.location}</span>
          <span>{formatDateTime(complaint.created_at)}</span>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">{complaint.description}</p>
      </div>

      {/* Aksi verifikasi / ubah status */}
      {complaint.status === 'menunggu' && (
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={submitVerify}
            disabled={submittingAction}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" /> Verifikasi Pengaduan
          </button>
          <button
            onClick={() => setActionStatus('ditolak')}
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 transition"
          >
            <XCircle className="h-4 w-4" /> Tolak
          </button>
        </div>
      )}

      {(actions.length > 0 && !(complaint.status === 'menunggu' && !actionStatus)) && (
        <form onSubmit={submitStatus} className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-slate-900">Ubah Status</h2>
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <button
                key={a.status}
                type="button"
                onClick={() => setActionStatus(a.status)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium capitalize transition ${
                  actionStatus === a.status ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {a.status}
              </button>
            ))}
          </div>
          {selectedAction?.needNotes && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{selectedAction.notesLabel} <span className="text-red-500">*</span></label>
              <textarea
                required
                rows={3}
                maxLength={1000}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
              />
            </div>
          )}
          {actionStatus && (
            <div className="flex gap-2">
              <button type="submit" disabled={submittingAction} className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-60">
                {submittingAction ? 'Menyimpan...' : 'Simpan Status'}
              </button>
              <button type="button" onClick={() => setActionStatus('')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                Batal
              </button>
            </div>
          )}
        </form>
      )}

      {actionError && <div className="mt-4"><ErrorState message={actionError} /></div>}

      {/* Tambah tindak lanjut */}
      {complaint.status !== 'selesai' && complaint.status !== 'ditolak' && (
        <form onSubmit={submitFollowUp} className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <MessageSquare className="h-4 w-4 text-sky-600" /> Tambah Tindak Lanjut
          </h2>
          <textarea
            required
            rows={3}
            maxLength={2000}
            value={followUpText}
            onChange={(e) => setFollowUpText(e.target.value)}
            placeholder="Catatan hasil pemeriksaan/langkah penanganan..."
            className="mt-3 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
          <button type="submit" disabled={submittingFollowUp} className="mt-3 flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-60">
            {submittingFollowUp ? 'Menyimpan...' : 'Simpan Tindak Lanjut'}
          </button>
        </form>
      )}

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
              <li key={ev.id}>
                <a
                  href={`/api/petugas/complaints/${complaint.id}/evidences/${ev.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700 hover:border-sky-300 hover:bg-sky-50 transition"
                >
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="truncate">{ev.file_name}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Riwayat status */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <History className="h-4 w-4 text-sky-600" /> Riwayat Status
        </h2>
        {histories.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada perubahan status.</p>
        ) : (
          <ol className="mt-4 space-y-4 border-l-2 border-slate-100 pl-5">
            {histories.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-sky-500" />
                <p className="text-sm font-medium text-slate-900">
                  {h.old_status ? `${h.old_status} → ${h.new_status}` : `Pengaduan dibuat (${h.new_status})`}
                </p>
                {h.notes && <p className="mt-0.5 text-sm text-slate-500">{h.notes}</p>}
                <p className="mt-0.5 text-xs text-slate-400">{h.user?.name ?? '-'} · {formatDateTime(h.created_at)}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Daftar tindak lanjut */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <MessageSquare className="h-4 w-4 text-sky-600" /> Tindak Lanjut ({followUps.length})
        </h2>
        {followUps.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada tindak lanjut.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {followUps.map((f) => (
              <li key={f.id} className="rounded-lg bg-slate-50 px-4 py-3">
                <p className="text-sm leading-relaxed text-slate-700">{f.description}</p>
                <p className="mt-1 text-xs text-slate-400">{f.user?.name ?? '-'} · {formatDateTime(f.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
      </Section>
    </>
  );
}
