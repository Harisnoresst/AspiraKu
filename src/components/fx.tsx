import { useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, type LucideIcon } from 'lucide-react';
import { useInView } from '@/hooks/useInView';
import { useCountUp } from '@/hooks/useCountUp';

/* Efek & kerangka halaman dashboard — gaya Digital Madinah, tema biru Aspiraku. */

// ---- Muncul halus saat masuk viewport ----
export function Reveal({ children, delay = 0, className = '', as = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'article' | 'section' }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const Tag = as as 'div';
  return (
    <Tag ref={ref} style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${inView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'} ${className}`}>
      {children}
    </Tag>
  );
}

// ---- Angka berhitung naik ----
export function CountUp({ value, format, className }: { value: number; format?: (n: number) => string; className?: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const n = useCountUp(value, 1200, inView);
  return <span ref={ref} className={className}>{format ? format(n) : Math.round(n).toLocaleString('id-ID')}</span>;
}

// ---- Garis progres atas halaman ----
export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setP(h > 0 ? window.scrollY / h : 0);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);
  return (
    <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent">
      <div className="h-full origin-left bg-gradient-to-r from-[#4A7CE0] to-[#C5DAFF]" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

// ---- Pembatas gelombang ----
export function Wave({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden className={`block h-8 w-full sm:h-14 ${className}`}>
      <path fill="currentColor" d="M0 44C200 92 420 0 720 34s520 62 720-6V80H0Z" />
    </svg>
  );
}

// ---- Ornamen geometris berputar pelan ----
export function Ornament({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="0.6">
      <g className="anim-spin-slow" style={{ transformOrigin: '100px 100px' }}>
        <circle cx="100" cy="100" r="97" strokeDasharray="1.5 4" />
        <rect x="30" y="30" width="140" height="140" rx="10" />
        <rect x="30" y="30" width="140" height="140" rx="10" transform="rotate(45 100 100)" />
      </g>
      <g className="anim-spin-rev" style={{ transformOrigin: '100px 100px' }}>
        <circle cx="100" cy="100" r="72" />
        <rect x="55" y="55" width="90" height="90" rx="8" />
        <rect x="55" y="55" width="90" height="90" rx="8" transform="rotate(45 100 100)" />
      </g>
    </svg>
  );
}

// ---- Header halaman selebar layar, menyatu dengan konten lewat gelombang ----
export function PageHeader({ icon: Icon, label, title, desc, children }: { icon: LucideIcon; label: string; title: string; desc?: string; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-[#0E1B3D] to-[#0A1530] text-white [clip-path:ellipse(100%_100%_at_50%_0%)]">
      {/* dekorasi: lingkaran besar polos + ikon raksasa transparan */}
      <span aria-hidden className="anim-blob pointer-events-none absolute -left-16 -top-10 h-64 w-64 rounded-full bg-[#4A7CE0]/25 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[28px] border-white/[0.04]" />
      <span aria-hidden className="pointer-events-none absolute -right-8 top-16 h-48 w-48 rounded-full bg-gradient-to-br from-[#9FC1FF]/20 to-transparent" />
      <Icon aria-hidden className="pointer-events-none absolute -bottom-10 right-[14%] hidden h-72 w-72 -rotate-12 text-white/[0.06] lg:block" strokeWidth={1} />

      <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pb-20 pt-24 sm:px-6 md:pb-28 md:pt-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="anim-in">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#C5DAFF]">
            <Icon className="h-3.5 w-3.5" /> {label}
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{title}</h1>
          {desc && <p className="mt-4 max-w-xl text-sm leading-relaxed text-blue-100/80 sm:text-base">{desc}</p>}
          {children && <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>}
        </div>

        <div className="relative hidden h-56 items-center justify-center lg:flex">
          <span className="anim-float relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-white/20 bg-white/10 text-white shadow-2xl shadow-[#0E1B3D]/50 backdrop-blur-md">
            <span className="absolute inset-2 rounded-[1.5rem] bg-gradient-to-br from-[#9FC1FF] to-[#4A7CE0]" />
            <Icon className="relative h-12 w-12" />
          </span>
          <span aria-hidden className="anim-float absolute left-6 top-6 flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur [animation-delay:-2s]">
            <img src="/images/logo-aspiraku.png" alt="" className="h-full w-full object-contain" />
          </span>
          <span aria-hidden className="anim-float absolute bottom-4 right-8 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#C5DAFF] backdrop-blur [animation-delay:-4s]"><CheckCircle2 className="h-4 w-4" /></span>
          <span aria-hidden className="anim-float absolute right-4 top-2 h-3 w-3 rounded-full bg-[#9FC1FF] [animation-delay:-1s]" />
        </div>
      </div>
    </header>
  );
}

// ---- Bagian konten terpusat dengan blob latar ----
export function Section({ children, className = '', wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <div className="anim-blob pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-[#C5DAFF]/40 blur-3xl" />
      <div className="anim-blob pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#DFEBFF]/60 blur-3xl [animation-delay:-5s]" />
      <div className={`relative mx-auto px-4 py-8 sm:px-6 sm:py-10 ${wide ? 'max-w-7xl' : 'max-w-6xl'} ${className}`}>{children}</div>
    </section>
  );
}

// ---- Chip filter (pengganti dropdown status) ----
export function FilterChips({ options, value, onChange, all = 'Semua' }: { options: string[]; value: string; onChange: (v: string) => void; all?: string }) {
  const chip = 'rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-all duration-200 active:scale-95';
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status">
      {['', ...options].map((o) => {
        const on = value === o;
        return (
          <button key={o || 'all'} type="button" onClick={() => onChange(o)} aria-pressed={on}
            className={`${chip} ${on ? 'border-transparent bg-[#4A7CE0] text-white shadow-md shadow-[#4A7CE0]/30' : 'border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-700'}`}>
            {o || all}
          </button>
        );
      })}
    </div>
  );
}