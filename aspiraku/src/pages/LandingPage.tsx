import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, Building2, Camera, CheckCircle2, Clock, Landmark, LineChart, Lock, Menu, Plus, Minus, PenLine, LogIn, Search, ShieldCheck, Trash2, History, X, Shield } from 'lucide-react';
import { StatusBadge } from '@/components/ui';
import { useReveal } from '@/hooks/useReveal';

/* ---------- data ---------- */
const HERO_IMG = '/images/hero.jpeg';

const STEPS = [
  { label: 'Dikirim', desc: 'Laporan diterima sistem dan menunggu verifikasi.', pct: 18, tone: 'bg-amber-50 text-amber-700' },
  { label: 'Diverifikasi', desc: 'Kelengkapan laporan diperiksa lalu diteruskan untuk ditangani.', pct: 45, tone: 'bg-sky-50 text-sky-700' },
  { label: 'Diproses', desc: 'Penanganan berjalan dan progres diperbarui secara berkala.', pct: 75, tone: 'bg-indigo-50 text-indigo-700' },
  { label: 'Selesai', desc: 'Pengaduan tuntas dan hasil tindak lanjut dapat Anda lihat.', pct: 100, tone: 'bg-emerald-50 text-emerald-700' },
];

const CATS = [
  { icon: <Building2 />, t: 'Infrastruktur', d: 'Jalan, drainase, dan fasilitas umum.', box: 'bg-sky-50', chip: 'text-sky-600' },
  { icon: <Trash2 />, t: 'Kebersihan', d: 'Sampah, lingkungan, dan sanitasi.', box: 'bg-amber-50', chip: 'text-amber-600' },
  { icon: <Landmark />, t: 'Pelayanan Publik', d: 'Administrasi dan layanan instansi.', box: 'bg-white border border-slate-200', chip: 'text-sky-600' },
  { icon: <Shield />, t: 'Keamanan', d: 'Ketertiban dan keselamatan warga.', box: 'bg-indigo-50', chip: 'text-indigo-600' },
];

const REPORTS = [
  { cat: 'Infrastruktur', t: 'Perbaikan lampu jalan Jl. Melati', status: 'diproses', pct: 75, when: '2 hari lalu', icon: <Building2 />, g: 'from-[#9FC1FF] to-[#4A7CE0]' },
  { cat: 'Kebersihan', t: 'Tumpukan sampah di pasar lama', status: 'diverifikasi', pct: 45, when: '4 hari lalu', icon: <Trash2 />, g: 'from-[#C5DAFF] to-[#6B9BF2]' },
  { cat: 'Pelayanan', t: 'Antrean layanan administrasi kelurahan', status: 'selesai', pct: 100, when: '1 minggu lalu', icon: <Landmark />, g: 'from-[#B8C7FF] to-[#5B6FD8]' },
];
const FILTERS = ['Semua laporan', 'Infrastruktur', 'Kebersihan', 'Pelayanan'];

const FEATURES = [
  { icon: <Search className="h-5 w-5" />, t: 'Lacak status laporan', d: 'Lihat setiap perubahan status secara langsung.', to: '/register' },
  { icon: <Camera className="h-5 w-5" />, t: 'Lampirkan bukti foto', d: 'Foto pendukung membantu laporan lebih cepat dipahami.', to: '/register' },
  { icon: <History className="h-5 w-5" />, t: 'Riwayat tindak lanjut', d: 'Catatan penanganan tersimpan rapi dan bisa dibuka kapan saja.', to: '/register' },
];

const HOW = [
  { n: '1', t: 'Tulis pengaduan', d: 'Isi judul, kategori, lokasi, dan deskripsi masalah dengan jelas.', icon: <PenLine className="h-7 w-7" /> },
  { n: '2', t: 'Lampirkan bukti', d: 'Tambahkan foto agar kondisi di lapangan mudah dipahami.', icon: <Camera className="h-7 w-7" /> },
  { n: '3', t: 'Verifikasi & proses', d: 'Laporan diperiksa lalu diteruskan ke pihak yang menangani.', icon: <ShieldCheck className="h-7 w-7" /> },
  { n: '4', t: 'Pantau hingga selesai', d: 'Ikuti status dan lihat hasil tindak lanjut secara terbuka.', icon: <CheckCircle2 className="h-7 w-7" /> },
];

const BARS = [['Infrastruktur', 86], ['Kebersihan', 64], ['Pelayanan', 52], ['Keamanan', 38]] as const;

const FAQ = [
  { q: 'Apa itu Aspiraku?', a: 'Aspiraku adalah platform aspirasi dan pengaduan masyarakat. Anda dapat melaporkan masalah, melampirkan bukti, lalu memantau penanganannya sampai selesai.' },
  { q: 'Apakah mendaftar berbayar?', a: 'Tidak. Pendaftaran akun gratis dan hanya membutuhkan nama, email, serta password.' },
  { q: 'Bagaimana saya tahu laporan sudah ditangani?', a: 'Setiap perubahan status tercatat di halaman detail pengaduan beserta catatan tindak lanjutnya.' },
  { q: 'Apakah data saya aman?', a: 'Laporan Anda hanya dapat dilihat oleh Anda dan pihak berwenang yang menanganinya.' },
];

/* ---------- util ---------- */
function BrandLogo({ light = false, size = 'md' }: { light?: boolean; size?: 'md' | 'lg' }) {
  const isLg = size === 'lg';
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`brand-grad flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md shadow-[#4A7CE0]/30 ${isLg ? 'h-11 w-11' : 'h-9 w-9'}`}>
        <img
          src="/images/logo-aspiraku.png"
          alt="Logo Aspiraku"
          className="h-full w-full object-contain"
        />
      </span>
      <span className={`font-extrabold tracking-tight ${isLg ? 'text-xl' : 'text-lg'} ${light ? 'text-white' : 'text-slate-900'}`}>
        Aspira<span className={light ? 'text-[#9FC1FF]' : 'text-sky-600'}>ku</span>
      </span>
    </span>
  );
}

function useAutoStep(len: number, ms = 2200) {
  const [i, setI] = useState(1);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % len), ms);
    return () => clearInterval(t);
  }, [paused, len, ms]);
  return { i, set: setI, pause: setPaused };
}

const Head = ({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) => (
  <div className="reveal">
    {eyebrow && <span className="text-xs font-extrabold uppercase tracking-widest text-sky-600">{eyebrow}</span>}
    <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
    {sub && <p className="mt-2 text-slate-500">{sub}</p>}
  </div>
);
const Wrap = ({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) => (
  <section id={id} className={`edge-soft scroll-mt-20 py-16 ${className}`}>
    <div className="mx-auto max-w-6xl px-5">{children}</div>
  </section>
);

/* ---------- page ---------- */
export default function LandingPage() {
  useReveal();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [filter, setFilter] = useState(0);
  const [faq, setFaq] = useState<number | null>(0);
  const [activeAlur, setActiveAlur] = useState(0);
  const { i, set, pause } = useAutoStep(STEPS.length);

  useEffect(() => {
    const f = () => setScrolled(scrollY > 8);
    f(); addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, []);

  const s = STEPS[i];
  const links = [['#layanan', 'Layanan'], ['#laporan', 'Laporan'], ['#alur', 'Alur'], ['#faq', 'FAQ']];
  const shown = REPORTS.filter((r) => filter === 0 || r.cat.startsWith(FILTERS[filter].slice(0, 6)));

  return (
    <div className="bg-white">
      <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled ? 'border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur' : 'bg-transparent'}`}>
        <div className="mx-auto flex max-w-6xl items-center px-5 py-3.5">
          <Link to="/"><BrandLogo light={!scrolled} /></Link>
          <nav className={`ml-12 hidden flex-1 items-center gap-8 text-sm font-semibold md:flex ${scrolled ? 'text-slate-500' : 'text-white/85'}`} aria-label="Navigasi">
            {links.map(([h, l]) => <a key={h} href={h} className={scrolled ? 'hover:text-sky-700' : 'hover:text-white'}>{l}</a>)}
          </nav>
          <div className="ml-auto hidden items-center gap-3 md:flex">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/20 hover:bg-sky-700"><PenLine className="h-4 w-4" />Buat pengaduan</Link>
            <Link to="/login" className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold ${scrolled ? 'border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700' : 'border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20'}`}><LogIn className="h-4 w-4" />Masuk</Link>
          </div>
          <button className={`ml-auto rounded-lg p-2 md:hidden ${scrolled ? 'text-slate-700' : 'text-white'}`} onClick={() => setMenu((v) => !v)} aria-label="Menu" aria-expanded={menu}>{menu ? <X /> : <Menu />}</button>
        </div>
        {menu && (
          <div className="anim-pop border-t border-slate-200 bg-white px-5 pb-5 md:hidden">
            {links.map(([h, l]) => <a key={h} href={h} onClick={() => setMenu(false)} className="block py-3 text-sm font-semibold text-slate-700">{l}</a>)}
            <div className="mt-2 flex gap-3"><Link to="/login" className="flex-1 rounded-xl border border-slate-300 py-2.5 text-center text-sm font-bold">Masuk</Link>
              <Link to="/register" className="flex-1 rounded-xl bg-sky-600 py-2.5 text-center text-sm font-bold text-white">Daftar</Link></div>
          </div>
        )}
      </header>

      {/* HERO */}
      <section
        className="relative overflow-hidden"
        style={{
          backgroundColor: '#27407A',
          backgroundImage: `linear-gradient(135deg, rgba(20,39,79,.92) 0%, rgba(39,64,122,.82) 55%, rgba(74,124,224,.68) 100%), url(${HERO_IMG})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="dots pointer-events-none absolute inset-0 opacity-10" />
        <div className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-[#78A3F8]/25 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-28 lg:grid-cols-2">
          <div className="anim-in">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#C5DAFF]">Aspirasi digital <span className="text-white/40">/</span> Suara warga</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl">
              Satu laporan kecil, <span className="bg-gradient-to-r from-[#C5DAFF] to-[#78A3F8] bg-clip-text text-transparent">perubahan nyata.</span>
            </h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-blue-100">Sampaikan keluhan dengan mudah, lampirkan bukti, dan pantau penanganannya hingga tuntas.</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register" className="group flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-sky-700 shadow-lg shadow-blue-950/30 hover:bg-blue-50">Mulai mengadu <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
              <a href="#alur" className="group flex items-center gap-1.5 px-3 py-3.5 text-sm font-bold text-white/90 hover:text-white">Pelajari alur <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></a>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#C5DAFF]"><ShieldCheck className="h-[18px] w-[18px]" />Data aman • Status transparan • Gratis</p>
          </div>

          {/* kartu simulasi */}
          <div className="anim-in relative mx-auto w-full max-w-lg lg:ml-auto" style={{ animationDelay: '.12s' }}>
            <div onMouseEnter={() => pause(true)} onMouseLeave={() => pause(false)}
              className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-[0_24px_50px_-20px_rgba(20,39,79,.6)] backdrop-blur">
              <div className="flex items-center justify-between"><span className="font-mono text-xs text-slate-400">ASP-2026-0142</span><span className={`rounded-full px-3 py-1 text-xs font-bold transition ${s.tone}`}>{s.label}</span></div>
              <h3 className="mt-3 text-lg font-extrabold text-slate-900">Lampu jalan padam di Jl. Melati</h3>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-sky-100"><div className="h-full rounded-full bg-gradient-to-r from-[#78A3F8] to-[#4A7CE0] transition-all duration-700" style={{ width: `${s.pct}%` }} /></div>
              <div className="mt-5 grid grid-cols-4 gap-2">
                {STEPS.map((st, k) => (
                  <div key={st.label} onMouseEnter={() => set(k)} className="flex cursor-default flex-col items-center gap-2 text-center">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-extrabold transition ${k <= i ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-200 bg-white text-slate-400'}`}>{k < i ? <CheckCircle2 className="h-4 w-4" /> : k + 1}</span>
                    <span className={`text-[11px] font-bold transition ${k === i ? 'text-sky-700' : 'text-slate-400'}`}>{st.label}</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 min-h-[44px] rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">{s.desc}</p>
            </div>
            <div className="anim-float absolute -left-5 -bottom-5 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:flex"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-5 w-5" /></span><div><p className="text-xs font-bold text-slate-900">Laporan selesai</p><p className="text-[11px] text-slate-500">Baru saja</p></div></div>
            <div className="anim-float absolute -right-4 -top-5 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:flex" style={{ animationDelay: '1.5s' }}><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><BellRing className="h-5 w-5" /></span><div><p className="text-xs font-bold text-slate-900">Status diperbarui</p><p className="text-[11px] text-slate-500">Notifikasi terkirim</p></div></div>
          </div>
        </div>
      </section>

      {/* STRIP */}
      <div className="bg-sky-600 text-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-sm font-semibold">
        <span className="flex items-center gap-2.5"><Clock className="h-[18px] w-[18px]" />Akses 24 jam</span>
        <span className="flex items-center gap-2.5"><ShieldCheck className="h-[18px] w-[18px]" />Data terlindungi</span>
        <span className="flex items-center gap-2.5"><LineChart className="h-[18px] w-[18px]" />Transparansi penanganan</span>
      </div></div>

      {/* KATEGORI */}
      <Wrap id="layanan">
        <Head title="Setiap masalah, ada jalannya." sub="Pilih kategori yang paling sesuai dengan laporan Anda." />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATS.map((c, k) => (
            <Link key={c.t} to="/register" style={{ transitionDelay: `${k * 60}ms` }} className={`reveal group block rounded-2xl p-6 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-200/60 ${c.box}`}>
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-sm transition group-hover:scale-105 [&>svg]:h-5 [&>svg]:w-5 ${c.chip}`}>{c.icon}</span>
              <h3 className="mt-4 text-xl font-extrabold text-slate-900">{c.t}</h3>
              <p className="mt-1 text-sm text-slate-500">{c.d}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-sky-600">Laporkan <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
      </Wrap>

      {/* LAPORAN */}
      <Wrap id="laporan" className="bg-gradient-to-b from-slate-50 to-[#EEF5FF]">
        <Head title="Pantau laporan yang sedang berjalan." sub="Contoh pengaduan • data simulasi" />
        <div className="mt-6 flex flex-wrap gap-3">
          {FILTERS.map((f, k) => (
            <button key={f} onClick={() => setFilter(k)} aria-pressed={k === filter}
              className={`rounded-xl border px-4 py-2 text-sm font-bold ${k === filter ? 'border-sky-600 bg-sky-600 text-white shadow' : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700'}`}>{f}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {shown.map((r) => (
            <article key={r.t} className="anim-in group overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl hover:shadow-blue-200/60">
              <div className={`relative flex h-36 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${r.g}`}>
                <div className="dots absolute inset-0 opacity-60" />
                <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20 transition group-hover:scale-125" />
                <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-sky-600 shadow-lg transition group-hover:scale-105 [&>svg]:h-7 [&>svg]:w-7">{r.icon}</span>
              </div>
              <div className="px-1 pb-1 pt-4">
                <div className="flex items-center justify-between"><span className="text-xs font-extrabold uppercase tracking-wide text-sky-600">{r.cat}</span><StatusBadge status={r.status} /></div>
                <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">{r.t}</h3>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sky-100"><div className="h-full rounded-full bg-sky-600 transition-all duration-700 group-hover:bg-[#3A66C4]" style={{ width: `${r.pct}%` }} /></div>
                <p className="mt-2 text-xs text-slate-500">{r.pct}% progres • {r.when}</p>
              </div>
            </article>
          ))}
        </div>
      </Wrap>

      {/* FITUR */}
      <section className="edge-soft bg-gradient-to-br from-[#EEF5FF] to-white py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-2">
          <div className="reveal">
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-[#27407A] sm:text-4xl">Laporan Anda.<br />Selalu terpantau.</h2>
            <p className="mt-4 text-slate-500">Setiap pengaduan punya jejak yang jelas dari awal hingga selesai.</p>
            <Link to="/register" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3.5 text-sm font-bold text-white hover:bg-sky-700">Coba sekarang <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="reveal rounded-3xl border border-slate-200 bg-white p-2.5 shadow-xl shadow-blue-200/40">
            {FEATURES.map((f) => (
              <Link key={f.t} to={f.to} className="group flex items-center gap-4 rounded-2xl p-4 hover:bg-sky-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition group-hover:bg-sky-600 group-hover:text-white">{f.icon}</span>
                <div className="min-w-0"><h3 className="font-bold text-slate-900">{f.t}</h3><p className="text-sm text-slate-500">{f.d}</p></div>
                <ArrowRight className="ml-auto h-5 w-5 shrink-0 text-sky-600 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ALUR */}
      <Wrap id="alur">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-sky-50 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-sky-700">Alur Pengaduan</span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Empat langkah, tanpa ribet
          </h2>
        </div>

        <div className="relative mt-14">
          {/* garis dasar + garis progres (desktop) */}
          <div className="absolute left-[12.5%] right-[12.5%] top-8 hidden h-0.5 bg-sky-100 lg:block" />
          <div
            className="absolute left-[12.5%] top-8 hidden h-0.5 bg-gradient-to-r from-[#78A3F8] to-[#3A66C4] transition-all duration-500 lg:block"
            style={{ width: `${(activeAlur / (HOW.length - 1)) * 75}%` }}
          />

          <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {HOW.map((h, k) => {
              const on = k === activeAlur;
              return (
                <div key={h.t} className="reveal" style={{ transitionDelay: `${k * 100}ms` }}>
                  <button
                    type="button"
                    onClick={() => setActiveAlur(k)}
                    onMouseEnter={() => setActiveAlur(k)}
                    className="group flex w-full flex-col items-center text-center"
                  >
                    <span
                      className={`relative flex h-16 w-16 items-center justify-center rounded-full transition-all duration-300 ${
                        k <= activeAlur
                          ? 'bg-sky-600 text-white shadow-xl shadow-blue-500/30'
                          : 'bg-white text-slate-400 ring-1 ring-slate-200'
                      } ${on ? 'scale-110' : ''}`}
                    >
                      {h.icon}
                      {on && <span className="absolute inset-0 animate-ping rounded-full bg-[#78A3F8]/30" />}
                      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#27407A] text-xs font-extrabold text-white">
                        {k + 1}
                      </span>
                    </span>
                    <h3 className="mt-5 text-lg font-bold text-slate-900">{h.t}</h3>
                    <p className="mt-2 max-w-[16rem] text-sm leading-relaxed text-slate-600">{h.d}</p>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </Wrap>

      {/* TRANSPARANSI */}
      <Wrap className="bg-gradient-to-b from-white to-[#EEF5FF]">
        <Head title="Transparansi yang dapat Anda lihat." sub="Ringkasan laporan berdasarkan kategori • data simulasi" />
        <div className="reveal mt-8 grid items-center gap-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-blue-200/40 md:grid-cols-2 md:p-9">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-sky-600">Laporan masuk</span>
            <p className="mt-2 text-5xl font-extrabold tracking-tight text-[#27407A]">1.248</p>
            <p className="mt-1 text-sm text-slate-500">Pengaduan tercatat • 92% telah ditindaklanjuti</p>
            <Link to="/register" className="mt-5 inline-flex rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700">Ikut berpartisipasi</Link>
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Berdasarkan kategori</h3>
            <div className="mt-4 space-y-3.5">
              {BARS.map(([k, v]) => (
                <div key={k}>
                  <div className="flex justify-between text-sm"><span className="font-semibold text-slate-600">{k}</span><span className="font-bold text-slate-900">{v}%</span></div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sky-100"><div className="bar-grow h-full rounded-full bg-gradient-to-r from-[#78A3F8] to-[#4A7CE0]" style={{ width: `${v}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Wrap>

      {/* FAQ */}
      <Wrap id="faq">
        <Head title="Kejelasan dimulai dari pertanyaan." sub="Pertanyaan yang sering diajukan." />
        <div className="mt-8 space-y-3">
          {FAQ.map((f, k) => {
            const o = faq === k;
            return (
              <div key={f.q} className="reveal">
                <div className={`rounded-2xl border bg-white transition ${o ? 'border-sky-300 shadow-lg shadow-blue-100' : 'border-slate-200 hover:border-sky-200'}`}>
                  <button
                    type="button"
                    onClick={() => setFaq(o ? null : k)}
                    aria-expanded={o}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-bold text-slate-900"
                  >
                    {f.q}
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${o ? 'bg-sky-600 text-white' : 'bg-sky-50 text-sky-600'}`}>
                      {o ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  {o && <p className="anim-in px-6 pb-5 leading-relaxed text-slate-600">{f.a}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </Wrap>

      {/* CTA — tanpa kotak/border */}
      <section className="edge-soft bg-gradient-to-b from-white to-[#EEF5FF] py-16">
        <div className="reveal mx-auto max-w-2xl px-5 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-[#27407A] sm:text-4xl">Siap menyampaikan aspirasi Anda?</h2>
          <p className="mt-3 text-slate-500 sm:text-lg">Daftar dalam satu menit dan buat pengaduan pertama Anda hari ini.</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-300/50 hover:bg-sky-700">
              Mulai sekarang <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="px-3 py-3.5 text-sm font-bold text-sky-700 hover:text-sky-600">Sudah punya akun? Masuk</Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gradient-to-br from-[#1B2F5E] to-[#2F55A8] text-blue-100">
        <div className="mx-auto max-w-6xl px-5 pb-7 pt-12">
          <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div><BrandLogo light size="lg" /><p className="mt-4 max-w-xs text-lg leading-snug text-white">Mendengar aspirasi,<br />menghadirkan solusi.</p></div>
            <div><h4 className="mb-3 font-bold text-[#BBD1FF]">Jelajahi</h4>{links.map(([h, l]) => <a key={h} href={h} className="block py-1 text-sm hover:text-white">{l}</a>)}</div>
            <div><h4 className="mb-3 font-bold text-[#BBD1FF]">Akun</h4><Link to="/login" className="block py-1 text-sm hover:text-white">Masuk</Link><Link to="/register" className="block py-1 text-sm hover:text-white">Daftar</Link></div>
            <div><h4 className="mb-3 font-bold text-[#BBD1FF]">Aspiraku</h4><span className="flex items-center gap-2 py-1 text-sm"><Lock className="h-3.5 w-3.5" />Data terlindungi</span><span className="flex items-center gap-2 py-1 text-sm"><LineChart className="h-3.5 w-3.5" />Transparan</span></div>
          </div>
          <div className="mt-8 border-t border-white/15 pt-5 text-sm text-[#BBD1FF]">© 2026 Aspiraku • Suara Anda, prioritas kami</div>
        </div>
      </footer>
    </div>
  );
}