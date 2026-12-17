import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList, FileBarChart2, FileText, History, LayoutDashboard, Loader2, LogOut, MessageSquareText, PlusCircle, Tag, UserCircle2, UserCog } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { roleHomePath, roleLabel, roleLoginPath, type Role } from '@/lib/auth';
import { ScrollProgress } from '@/components/fx';

interface NavItem { to: string; label: string; short: string; icon: ReactNode; end?: boolean }
const ic = 'h-[18px] w-[18px]';
const ITEM_H = 44;
const GAP = 4;
const SHOW = 'opacity-0 transition-opacity duration-200 group-hover/side:opacity-100 group-focus-within/side:opacity-100';

function navItems(role: Role): NavItem[] {
  const base = role === 'super_admin' ? '/admin' : role === 'petugas' ? '/petugas' : '/pelapor';
  const dashboard: NavItem = { to: base, label: 'Dashboard', short: 'Beranda', icon: <LayoutDashboard className={ic} />, end: true };
  if (role === 'super_admin') {
    return [
      dashboard,
      { to: '/admin/pengaduan', label: 'Pengaduan', short: 'Aduan', icon: <FileText className={ic} /> },
      { to: '/admin/kategori', label: 'Kategori', short: 'Kategori', icon: <Tag className={ic} /> },
      { to: '/admin/petugas', label: 'Petugas', short: 'Petugas', icon: <UserCog className={ic} /> },
      { to: '/admin/penugasan', label: 'Penugasan', short: 'Tugas', icon: <ClipboardList className={ic} /> },
      { to: '/admin/statistik', label: 'Statistik', short: 'Statistik', icon: <FileBarChart2 className={ic} /> },
      { to: '/admin/aktivitas', label: 'Aktivitas', short: 'Log', icon: <History className={ic} /> },
      { to: '/admin/profil', label: 'Profil', short: 'Akun', icon: <UserCircle2 className={ic} /> },
    ];
  }
  const mine = role === 'petugas' ? '/petugas' : '/pelapor';
  return [
    dashboard,
    { to: `${mine}/pengaduan`, label: 'Pengaduan Saya', short: 'Pengaduan', icon: <FileText className={ic} /> },
    { to: `${mine}/profil`, label: 'Profil', short: 'Akun', icon: <UserCircle2 className={ic} /> },
  ];
}

function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`brand-grad flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md shadow-[#4A7CE0]/40 ${className}`}>
      <img
        src="/images/logo-aspiraku.png"
        alt="Logo Aspiraku"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export default function DashboardShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const items = navItems(user.role);
  const idx = items.reduce((best, i, k) => ((i.end ? pathname === i.to : pathname.startsWith(i.to)) ? k : best), -1);
  const home = roleHomePath(user.role);
  const isPelapor = user.role === 'pelapor';
  const createTo = '/pelapor/pengaduan/buat';

  const handleLogout = async () => {
    setLoggingOut(true);
    const target = roleLoginPath(user.role);
    await logout();
    navigate(target, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <ScrollProgress />

      {/* ===== Sidebar desktop: rail 72px, melebar saat hover/fokus ===== */}
      <aside className="group/side fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col overflow-hidden bg-gradient-to-b from-[#0E1B3D] to-[#0A1530] py-5 text-white transition-[width,box-shadow] duration-300 ease-out hover:w-60 hover:shadow-2xl hover:shadow-[#0E1B3D]/40 focus-within:w-60 md:flex">
        {/* dekorasi sidebar */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <span className="anim-blob absolute -left-10 -top-10 h-40 w-40 rounded-full bg-[#4A7CE0]/30 blur-3xl" />
          <span className="absolute -left-16 top-[42%] h-44 w-44 rounded-full border-[18px] border-white/[0.04]" />
          <span className="anim-blob absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-[#9FC1FF]/15 blur-3xl [animation-delay:-4s]" />
          <MessageSquareText className="absolute -bottom-6 -left-8 h-36 w-36 -rotate-12 text-white/[0.05]" strokeWidth={1} />
          <span className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-[#9FC1FF]/30 to-transparent" />
        </div>
        <Link to={home} className="mx-3.5 flex h-11 items-center gap-3 rounded-xl" aria-label="Aspiraku">
          <BrandMark className="h-11 w-11 transition-transform duration-300 group-hover/side:rotate-[360deg]" />
          <span className={`whitespace-nowrap text-sm font-bold leading-tight ${SHOW}`}>
            Aspira<span className="text-[#9FC1FF]">ku</span>
            <span className="block text-[10px] font-medium text-blue-200/70">{roleLabel(user.role)}</span>
          </span>
        </Link>

        <div className="mx-4 mt-5 h-px bg-white/10" />

        <nav className="relative mt-5 flex flex-col px-3.5" style={{ gap: GAP }} aria-label="Menu utama">
          {idx >= 0 && (
            <>
              <span aria-hidden className="absolute left-3.5 right-3.5 top-0 rounded-xl bg-white/10 ring-1 ring-white/10 transition-transform duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
                style={{ height: ITEM_H, transform: `translateY(${idx * (ITEM_H + GAP)}px)` }} />
              <span aria-hidden className="absolute left-0 top-0 w-1 rounded-r-full bg-[#9FC1FF] transition-transform duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
                style={{ height: ITEM_H, transform: `translateY(${idx * (ITEM_H + GAP)}px)` }} />
            </>
          )}
          {items.map((n, k) => {
            const on = k === idx;
            return (
              <NavLink key={n.to} to={n.to} end={n.end} aria-current={on ? 'page' : undefined} style={{ height: ITEM_H }}
                className={`relative flex items-center gap-3 rounded-xl px-[13px] text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#9FC1FF] ${on ? 'text-white' : 'text-blue-100/65 hover:text-white'}`}>
                <span className={`shrink-0 transition-all duration-300 ${on ? 'scale-110 text-[#C5DAFF]' : 'group-hover/side:scale-100'}`}>{n.icon}</span>
                <span className={`whitespace-nowrap ${SHOW}`}>{n.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 px-3.5">
          {isPelapor && (
            <Link to={createTo} className="relative flex h-11 w-full items-center gap-3 overflow-hidden rounded-xl bg-[#9FC1FF] px-[13px] text-sm font-bold text-[#0E1B3D] transition-all hover:bg-[#C5DAFF] active:scale-95">
              <span className="anim-pulse-ring absolute inset-0 rounded-xl" aria-hidden />
              <PlusCircle className="h-[18px] w-[18px] shrink-0" />
              <span className={`whitespace-nowrap ${SHOW}`}>Buat Pengaduan</span>
            </Link>
          )}
          <button type="button" onClick={handleLogout} disabled={loggingOut}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-[13px] text-sm font-medium text-red-300/80 transition-colors hover:bg-red-500/15 hover:text-red-200 disabled:opacity-60">
            {loggingOut ? <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin" /> : <LogOut className="h-[18px] w-[18px] shrink-0" />}
            <span className={`whitespace-nowrap ${SHOW}`}>Keluar</span>
          </button>
        </div>
      </aside>

      {/* ===== Mobile: header kecil + tab bar bawah ===== */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between bg-[#0E1B3D]/85 px-4 backdrop-blur-lg md:hidden">
        <Link to={home} className="flex items-center gap-2">
          <BrandMark className="h-8 w-8" />
          <span className="text-base font-bold tracking-tight text-white">Aspira<span className="text-[#9FC1FF]">ku</span></span>
        </Link>
        {isPelapor ? (
          <Link to={createTo} className="inline-flex items-center gap-1.5 rounded-full bg-[#9FC1FF] px-3.5 py-1.5 text-xs font-bold text-[#0E1B3D] shadow-md shadow-[#9FC1FF]/30 transition active:scale-95">
            <PlusCircle className="h-3.5 w-3.5" /> Buat
          </Link>
        ) : (
          <button onClick={handleLogout} disabled={loggingOut} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-red-200 transition active:scale-95 disabled:opacity-60">
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        )}
      </header>

      <nav aria-label="Menu utama" className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-white/10 bg-[#0E1B3D]/95 p-1.5 shadow-2xl shadow-[#0E1B3D]/40 backdrop-blur-lg md:hidden">
        <div className="relative flex">
          {idx >= 0 && (
            <span aria-hidden className="absolute inset-y-0 rounded-xl bg-white/10 transition-transform duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
              style={{ width: `${100 / items.length}%`, transform: `translateX(${idx * 100}%)` }} />
          )}
          {items.map((n, k) => {
            const on = k === idx;
            return (
              <NavLink key={n.to} to={n.to} end={n.end} aria-current={on ? 'page' : undefined}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 font-semibold transition-colors ${items.length > 5 ? 'text-[9px]' : 'text-[10px]'} ${on ? 'text-[#C5DAFF]' : 'text-blue-100/60'}`}>
                <span className={`transition-transform duration-300 ${on ? '-translate-y-0.5 scale-110' : ''}`}>{n.icon}</span>
                {n.short}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <div className="md:pl-[72px]">
        <main key={pathname} className="anim-page-in pb-28 md:pb-10"><Outlet /></main>
      </div>
    </div>
  );
}