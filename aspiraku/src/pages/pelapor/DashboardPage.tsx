import ComplaintDashboard from '@/components/ComplaintDashboard';

export default function DashboardPage() {
  return (
    <ComplaintDashboard endpoint="/pelapor/dashboard" base="/pelapor" eyebrow="Selamat datang kembali"
      subtitle="Pantau status pengaduan Anda atau sampaikan aspirasi baru hari ini." emptyTitle="Belum ada pengaduan"
      emptyDesc="Buat pengaduan pertama Anda sekarang." canCreate />
  );
}
