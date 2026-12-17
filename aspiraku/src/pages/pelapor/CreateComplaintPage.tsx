import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, ImagePlus, Loader2, PlusCircle, Send, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useApiList, type LaravelPage } from '@/hooks/useApiList';
import { ErrorState, FormField } from '@/components/ui';
import { PageHeader, Section } from '@/components/fx';
import type { CategoryOption } from './ComplaintsPage';

const MAX_FILES = 5;
const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'application/pdf'];

const fmtSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function CreateComplaintPage() {
  const navigate = useNavigate();
  const { data: categories } = useApiList<LaravelPage<CategoryOption>>('/public/categories', { per_page: 100 });

  const [form, setForm] = useState({ title: '', category_id: '', description: '', location: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // tambahkan file (dari klik maupun drag & drop), validasi satu per satu
  const addFiles = (incoming: File[]) => {
    if (incoming.length === 0) return;
    const problems: string[] = [];
    const accepted: File[] = [];
    for (const f of incoming) {
      if (!ALLOWED.includes(f.type)) { problems.push(`${f.name}: format harus JPG, PNG, atau PDF`); continue; }
      if (f.size > MAX_SIZE) { problems.push(`${f.name}: melebihi 2 MB`); continue; }
      if (files.some((x) => x.name === f.name && x.size === f.size) || accepted.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (files.length + accepted.length >= MAX_FILES) { problems.push(`Maksimal ${MAX_FILES} file bukti`); break; }
      accepted.push(f);
    }
    if (accepted.length) setFiles((fs) => [...fs, ...accepted]);
    setError(problems.length ? problems.join('. ') + '.' : '');
  };

  const onFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = '';
  };

  const onDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  // pratinjau gambar; dilepas saat daftar berubah / komponen ditutup
  const previews = useMemo(() => files.map((f) => (f.type.startsWith('image/') ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => u && URL.revokeObjectURL(u)), [previews]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const body = new FormData();
      body.append('title', form.title);
      body.append('category_id', form.category_id);
      body.append('description', form.description);
      body.append('location', form.location);
      files.forEach((f) => body.append('evidences[]', f));

      const res = await api.post<{ complaint: { id: number } }>('/pelapor/complaints', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/pelapor/pengaduan/${res.data.complaint.id}`, { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader icon={PlusCircle} label="Pengaduan baru" title="Buat Pengaduan" desc="Isi detail keluhan Anda. Nomor tiket dibuat otomatis setelah dikirim." />
      <Section>
      <div className="max-w-2xl">

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <form onSubmit={submit} className="anim-in space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><FormField label="Judul pengaduan">
          <input
            type="text"
            required
            maxLength={150}
            value={form.title}
            onChange={set('title')}
            placeholder="Contoh: Jalan berlubang di depan rumah"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
        </FormField>

        <FormField label="Kategori">
          <select
            required
            value={form.category_id}
            onChange={set('category_id')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
          >
            <option value="">Pilih kategori...</option>
            {categories?.data.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Deskripsi" hint="Jelaskan kronologi dan detail kelahan.">
          <textarea
            required
            rows={5}
            maxLength={5000}
            value={form.description}
            onChange={set('description')}
            placeholder="Uraikan keluhan Anda sedetail mungkin..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
        </FormField>

        <FormField label="Lokasi kejadian">
          <input
            type="text"
            required
            maxLength={255}
            value={form.location}
            onChange={set('location')}
            placeholder="Contoh: Jl. Merdeka No. 10, RT 03"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
        </FormField>

        <FormField label="Bukti (foto/PDF)" hint={`Maks ${MAX_FILES} file, tiap file maks 2 MB (jpg, jpeg, png, pdf)`}>
          <div
            role="button"
            tabIndex={0}
            aria-label="Area unggah bukti. Klik atau seret file ke sini."
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
            onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setDragging(true); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-9 text-center outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#4A7CE0] ${
              dragging ? 'scale-[1.01] border-[#4A7CE0] bg-[#EAF1FF]' : 'border-slate-300 hover:border-[#4A7CE0] hover:bg-[#F4F8FF]'
            }`}
          >
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${dragging ? 'bg-[#4A7CE0] text-white' : 'bg-[#EAF1FF] text-[#4A7CE0]'}`}>
              <ImagePlus className="h-6 w-6" />
            </span>
            <span className="text-sm font-semibold text-slate-700">{dragging ? 'Lepaskan file di sini' : 'Seret & lepas file ke sini'}</span>
            <span className="text-xs text-slate-500">atau <span className="font-semibold text-[#2457C5] underline underline-offset-2">klik untuk memilih</span></span>
            <input ref={inputRef} type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={onFilesChange} className="hidden" />
          </div>

          {files.length > 0 && (
            <>
              <p className="mt-3 text-xs font-medium text-slate-500">{files.length}/{MAX_FILES} file dipilih</p>
              <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {files.map((f, i) => (
                  <li key={`${f.name}-${f.size}-${i}`} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="flex h-24 items-center justify-center bg-white">
                      {previews[i] ? <img src={previews[i]!} alt={f.name} className="h-full w-full object-cover" /> : <FileText className="h-9 w-9 text-slate-400" />}
                    </div>
                    <div className="px-2.5 py-2">
                      <p className="truncate text-xs font-semibold text-slate-700" title={f.name}>{f.name}</p>
                      <p className="text-[11px] text-slate-400">{fmtSize(f.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                      aria-label={`Hapus ${f.name}`}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0E1B3D]/75 text-white transition hover:bg-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </FormField>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-60 disabled:cursor-not-allowed sm:w-auto"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {submitting ? 'Mengirim...' : 'Kirim Pengaduan'}
        </button>
      </form>
      </div>
      </Section>
    </>
  );
}