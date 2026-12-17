import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Paperclip,
  Pencil,
  UserPlus,
  X,
  ZoomIn,
} from 'lucide-react';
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

function isImageEvidence(ev: Evidence): boolean {
  if (ev.file_type?.toLowerCase().startsWith('image/')) return true;
  return /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(ev.file_name);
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

  // Preview & lightbox bukti
  const [mediaUrls, setMediaUrls] = useState<Record<number, string>>({});
  const [mediaFailed, setMediaFailed] = useState<Record<number, boolean>>({});
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<{ ev: Evidence; url: string } | null>(null);
  const createdUrlsRef = useRef<string[]>([]);

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError('');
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

  // Muat blob URL otomatis untuk semua bukti gambar
  useEffect(() => {
    const evidences = complaint?.evidences ?? [];
    if (!complaint || evidences.length === 0) return;

    let cancelled = false;
    const localUrls: string[] = [];

    evidences.filter(isImageEvidence).forEach(async (ev) => {
      try {
        const res = await api.get(`/admin/complaints/${complaint.id}/evidences/${ev.id}`, {
          responseType: 'blob',
        });
        if (cancelled) return;
        const mime =
          res.data.type && res.data.type !== 'application/octet-stream'
            ? res.data.type
            : ev.file_type || 'image/jpeg';
        const url = URL.createObjectURL(new Blob([res.data], { type: mime }));
        localUrls.push(url);
        createdUrlsRef.current.push(url);
        setMediaUrls((prev) => ({ ...prev, [ev.id]: url }));
      } catch {
        if (!cancelled) setMediaFailed((prev) => ({ ...prev, [ev.id]: true }));
      }
    });

    return () => {
      cancelled = true;
      localUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [complaint]);

  // Tutup lightbox dengan Escape
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setLightbox(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  // Bersihkan semua blob URL saat unmount
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      createdUrlsRef.current = [];
    };
  }, []);

  const fetchEvidenceUrl = async (ev: Evidence): Promise<string | null> => {
    if (mediaUrls[ev.id]) return mediaUrls[ev.id];
    if (!complaint) return null;
    try {
      const res = await api.get(`/admin/complaints/${complaint.id}/evidences/${ev.id}`, {
        responseType: 'blob',
      });
      const mime =
        res.data.type && res.data.type !== 'application/octet-stream' ? res.data.type : ev.file_type;
      const url = URL.createObjectURL(new Blob([res.data], { type: mime }));
      createdUrlsRef.current.push(url);
      setMediaUrls((prev) => ({ ...prev, [ev.id]: url }));
      return url;
    } catch {
      setMediaFailed((prev) => ({ ...prev, [ev.id]: true }));
      return null;
    }
  };

  const handleOpenEvidence = async (ev: Evidence) => {
    setOpeningId(ev.id);
    const url = await fetchEvidenceUrl(ev);
    setOpeningId(null);
    if (!url) return;

    if (isImageEvidence(ev)) {
      setLightbox({ ev, url });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownloadEvidence = async (ev: Evidence) => {
    setOpeningId(ev.id);
    const url = await fetchEvidenceUrl(ev);
    setOpeningId(null);
    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    a.download = ev.file_name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const submitAssignment = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/admin/assignments', {
        complaint_id: id,
        officer_id: officerId,
        notes: notes || undefined,
      });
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
  const evidences = complaint.evidences ?? [];
  const imageList = evidences.filter(isImageEvidence);
  const fileList = evidences.filter((ev) => !isImageEvidence(ev));

  return (
    <>
      <PageHeader
        icon={FileText}
        label="Detail pengaduan"
        title="Detail Pengaduan"
        desc={`Tiket ${complaint.ticket_number} · ${complaint.category?.name ?? 'Tanpa kategori'}`}
      >
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali
        </button>
      </PageHeader>

      <Section>
        <div className="max-w-3xl">
          <div className="mt-4 card-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-sm text-slate-500">{complaint.ticket_number}</span>
              <StatusBadge status={complaint.status} />
            </div>
            <h2 className="mt-2 text-xl font-bold leading-snug text-slate-900">{complaint.title}</h2>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
              <span>
                Pelapor: <strong className="font-medium text-slate-700">{complaint.user?.name ?? '-'}</strong> ({complaint.user?.email ?? '-'})
              </span>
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
                  className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
                >
                  <UserPlus className="h-4 w-4" /> {activeAssignment ? 'Ganti Petugas' : 'Tugaskan'}
                </button>
              )}
            </div>
            {activeAssignment ? (
              <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
                <p className="font-medium text-slate-900">{activeAssignment.officer?.name}</p>
                <p className="text-slate-500">
                  Ditugaskan oleh {activeAssignment.assigner?.name ?? '-'} · {formatDate(activeAssignment.assigned_at)}
                </p>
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
                  {complaint.assignments
                    .filter((a) => !a.is_active)
                    .map((a) => (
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
              <Paperclip className="h-4 w-4 text-sky-600" /> Bukti ({evidences.length})
            </h2>

            {evidences.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Tidak ada bukti.</p>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Grid preview foto */}
                {imageList.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {imageList.map((ev) => {
                      const url = mediaUrls[ev.id];
                      const failed = mediaFailed[ev.id];
                      return (
                        <div key={ev.id} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => handleOpenEvidence(ev)}
                            disabled={failed || openingId === ev.id}
                            className="relative block aspect-[4/3] w-full overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-sky-500"
                          >
                            {url ? (
                              <>
                                <img
                                  src={url}
                                  alt={ev.file_name}
                                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                />
                                <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 transition group-hover:bg-slate-900/35">
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 opacity-0 shadow-md transition group-hover:opacity-100">
                                    <ZoomIn className="h-3.5 w-3.5 text-sky-600" /> Lihat
                                  </span>
                                </span>
                              </>
                            ) : failed ? (
                              <div className="flex h-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-slate-400">
                                <ImageIcon className="h-6 w-6 text-slate-300" />
                                <span>Gagal memuat foto</span>
                              </div>
                            ) : (
                              <div className="flex h-full items-center justify-center text-slate-400">
                                <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                              </div>
                            )}
                          </button>

                          <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-3 py-2">
                            <span className="truncate text-xs text-slate-600" title={ev.file_name}>
                              {ev.file_name}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownloadEvidence(ev)}
                              title="Unduh foto"
                              className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Lampiran non-gambar (PDF/dokumen) */}
                {fileList.length > 0 && (
                  <ul className="space-y-2">
                    {fileList.map((ev) => (
                      <li key={ev.id} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEvidence(ev)}
                          disabled={openingId === ev.id}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 disabled:opacity-60"
                        >
                          {openingId === ev.id ? (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-600" />
                          ) : (
                            <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span className="truncate">{ev.file_name}</span>
                          <ExternalLink className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadEvidence(ev)}
                          title="Unduh file"
                          className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-600"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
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

          <Modal
            open={modalOpen}
            title={activeAssignment ? 'Ganti Petugas' : 'Tugaskan Petugas'}
            onClose={() => setModalOpen(false)}
          >
            <form onSubmit={submitAssignment} className="space-y-4">
              {formError && <ErrorState message={formError} />}
              <p className="text-sm text-slate-500">
                {activeAssignment
                  ? 'Penugasan lama akan diakhiri (tercatat di riwayat), lalu petugas baru ditetapkan.'
                  : 'Pilih petugas untuk menangani pengaduan ini.'}
              </p>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Petugas</label>
                <select
                  required
                  value={officerId}
                  onChange={(e) => setOfficerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 transition focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">Pilih petugas...</option>
                  {officers?.data
                    .filter((o) => o.is_active)
                    .map((o) => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Catatan <span className="text-slate-400">(opsional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                >
                  <Pencil className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </Modal>
        </div>
      </Section>

      {/* Lightbox preview foto ukuran penuh */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.ev.file_name}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-pop relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white">
              <span className="truncate text-sm font-medium">{lightbox.ev.file_name}</span>
              <div className="flex items-center gap-1.5">
                <a
                  href={lightbox.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Tab baru
                </a>
                <a
                  href={lightbox.url}
                  download={lightbox.ev.file_name}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500"
                >
                  <Download className="h-3.5 w-3.5" /> Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  aria-label="Tutup preview"
                  className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-black/40 p-4">
              <img
                src={lightbox.url}
                alt={lightbox.ev.file_name}
                className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}