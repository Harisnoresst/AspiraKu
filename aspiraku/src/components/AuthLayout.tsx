import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export type AuthVariant = 'warga' | 'petugas' | 'admin';

// Gaya input untuk kartu kaca (dipakai halaman masuk & daftar)
export const authInput =
  'glass-input w-full rounded-2xl border border-white/30 bg-white/15 py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-white/60 backdrop-blur-md transition-all duration-200 focus:outline-none focus:border-[#9FC1FF] focus:bg-white/20 focus:ring-4 focus:ring-[#78A3F8]/30';
export const authLabel = 'mb-2 block text-sm font-semibold text-white';
export const authSubmit =
  'flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C5DAFF] to-[#78A3F8] px-4 py-4 text-sm font-extrabold text-[#14274F] shadow-lg shadow-[#14274F]/30 hover:from-[#DFEBFF] hover:to-[#9FC1FF] disabled:cursor-not-allowed disabled:opacity-60';

const COPY: Record<AuthVariant, { head: string; sub: string }> = {
  warga: {
    head: 'Suarakan Aspirasi dengan Mudah',
    sub: 'Sampaikan pengaduan, lampirkan bukti, dan pantau tindak lanjutnya dalam satu platform yang transparan.',
  },
  petugas: {
    head: 'Tangani Laporan dengan Tepat',
    sub: 'Lihat tugas, verifikasi laporan, dan perbarui progres penanganan kapan saja.',
  },
  admin: {
    head: 'Kelola Layanan dengan Kendali Penuh',
    sub: 'Pantau pengaduan, penugasan, statistik, dan seluruh aktivitas sistem di satu tempat.',
  },
};

export default function AuthLayout({
  variant = 'warga',
  title,
  subtitle,
  children,
  footer,
}: {
  variant?: AuthVariant;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const t = COPY[variant];

  return (
    <div className="grid min-h-screen bg-[#EEF5FF] lg:grid-cols-2">
      {/* Tombol Kembali ke Beranda (glassmorphism, rapi & kecil) */}
      <Link
        to="/"
        className="group absolute left-6 top-6 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md transition-all duration-200 hover:border-[#9FC1FF] hover:bg-white/25 hover:text-[#C5DAFF] lg:left-9 lg:top-7 lg:border-white/80 lg:bg-white/45 lg:text-slate-700 lg:shadow-[0_4px_16px_-4px_rgba(74,124,224,0.18)] lg:hover:border-[#78A3F8] lg:hover:bg-white/75 lg:hover:text-[#4A7CE0]"
      >
        <ArrowLeft className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" />
        Kembali ke Beranda
      </Link>

      {/* Kiri: dasar bersih + gradasi biru soft & lavender di ujung kiri atas dan ujung kanan bawah */}
      <aside
        className="relative hidden overflow-hidden bg-[#F8FBFF] lg:flex lg:flex-col lg:items-center lg:justify-center lg:px-14 lg:pb-24 lg:pt-12"
        style={{
          backgroundImage: [
            // Ujung kiri atas: biru soft + sentuhan sky (membuat tombol glassmorphism lebih jelas)
            'radial-gradient(circle at 0% 0%, rgba(120, 163, 248, 0.42) 0%, rgba(186, 230, 253, 0.24) 28%, transparent 56%)',
            // Ujung bawah kanan: biru soft berpadu soft lavender/indigo
            'radial-gradient(circle at 100% 100%, rgba(159, 193, 255, 0.48) 0%, rgba(199, 210, 254, 0.34) 30%, transparent 60%)',
          ].join(', '),
        }}
      >
        <div className="pointer-events-none absolute right-16 top-16 h-64 w-64 rounded-full border border-sky-200/60" />

        <div className="relative flex w-full flex-col items-center text-center">
          <img
            src="/images/aspirakuLogin.png"
            alt="Ilustrasi AspiraKu"
            className="max-h-[400px] w-full max-w-[480px] object-contain drop-shadow-md"
          />
          <h2 className="-mt-10 text-2xl font-extrabold tracking-tight text-slate-900">{t.head}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">{t.sub}</p>
        </div>
      </aside>

      {/* Kanan: gambar latar dari public + overlay gradasi biru + kartu kaca */}
      <main className="relative flex items-center justify-center overflow-hidden bg-[#14274F] px-5 pb-10 pt-28 lg:py-10">
        <img
          src="/images/aspirakuLogin2.jpeg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        {/* Overlay gradasi biru di atas gambar */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#2F55A8]/85 via-[#27407A]/10 to-[#14274F]/10" />

        <div className="dots pointer-events-none absolute inset-0 opacity-25" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-[#78A3F8]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-80 w-80 rounded-full bg-[#5B8DEF]/30 blur-3xl" />
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-40 bg-gradient-to-r from-[#EEF5FF] to-transparent lg:block" />

        <div className="anim-in relative w-full max-w-[460px] rounded-[2rem] border border-white/25 bg-white/10 p-7 text-white shadow-2xl shadow-[#0B1730]/40 backdrop-blur-2xl sm:p-9">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-2.5">
              <span className="brand-grad flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md shadow-[#4A7CE0]/30">
                <img
                  src="/images/logo-aspiraku.png"
                  alt="Logo Aspiraku"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Aspira<span className="text-[#9FC1FF]">ku</span>
              </span>
            </span>
          </div>
          <h1 className="mt-6 text-center text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mx-auto mt-2 max-w-xs text-center text-sm leading-relaxed text-white/80">{subtitle}</p>
          {children}
          <p className="mt-7 text-center text-sm text-white/80">{footer}</p>
        </div>
      </main>
    </div>
  );
}

// Tautan di footer kartu kaca
export const authLink =
  'font-bold text-white underline decoration-[#9FC1FF] decoration-2 underline-offset-4 hover:text-[#C5DAFF]';