import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, History, MapPin, MessageSquare, Paperclip } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { ErrorState, LoadingState, StatusBadge, formatDate, formatDateTime } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';
import type { Complaint } from './ComplaintsPage';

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

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [histories, setHistories] = useState<HistoryItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api.get(`/pelapor/complaints/${id}`),
      api.get(`/pelapor/complaints/${id}/histories`),
      api.get(`/pelapor/complaints/${id}/follow-ups`),
    ])
      .then(([c, h, f]) => {
        setComplaint(c.data.complaint);
        setEvidences(c.data.complaint.evidences ?? []);
        setHistories(h.data.histories);
        setFollowUps(f.data.follow_ups);
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Section><LoadingState /></Section>;
  if (error) return <Section><ErrorState message={error} /></Section>;
  if (!complaint) return <Section><ErrorState message="Pengaduan tidak ditemukan." /></Section>;

  return (
    <>
      <PageHeader icon={FileText} label="Detail pengaduan" title="Detail Pengaduan" desc={`Tiket ${complaint.ticket_number} · ${complaint.category?.name ?? 'Tanpa kategori'}`}>
        <Link to="/pelapor/pengaduan" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]"><ArrowLeft className="h-4 w-4" /> Kembali ke daftar</Link>
      </PageHeader>

      <Section>
    <div className="max-w-3xl">
      {/* Ringkasan */}
      <div className="mt-4 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-sm text-slate-500">{complaint.ticket_number}</span>
          <StatusBadge status={complaint.status} />
        </div>
        <h2 className="mt-2 text-xl font-bold text-slate-900 leading-snug">{complaint.title}</h2>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
          <span>Kategori: <strong className="font-medium text-slate-700">{complaint.category?.name ?? '-'}</strong></span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {complaint.location}</span>
          <span>Dibuat: {formatDateTime(complaint.created_at)}</span>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">{complaint.description}</p>
      </div>

      {/* Bukti */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <Paperclip className="h-4 w-4 text-sky-600" /> Bukti ({evidences.length})
        </h2>
        {evidences.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Tidak ada bukti dilampirkan.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {evidences.map((ev) => (
              <li key={ev.id}>
                <a
                  href={`/api/pelapor/complaints/${complaint.id}/evidences/${ev.id}`}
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
                <p className="mt-0.5 text-xs text-slate-400">
                  {h.user?.name ?? '-'} · {formatDateTime(h.created_at)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Tindak lanjut */}
      <div className="mt-6 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <MessageSquare className="h-4 w-4 text-sky-600" /> Tindak Lanjut Petugas
        </h2>
        {followUps.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada tindak lanjut dari petugas.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {followUps.map((f) => (
              <li key={f.id} className="rounded-lg bg-slate-50 px-4 py-3">
                <p className="text-sm leading-relaxed text-slate-700">{f.description}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {f.user?.name ?? '-'} · {formatDateTime(f.created_at)}
                </p>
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
