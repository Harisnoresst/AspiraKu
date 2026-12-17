import ComplaintDashboard from '@/components/ComplaintDashboard';

export default function DashboardPage() {
  return (
    <ComplaintDashboard endpoint="/petugas/dashboard" base="/petugas" eyebrow="Portal petugas" title="Tugas Saya"
      subtitle="Pengaduan yang ditugaskan kepada Anda." emptyTitle="Belum ada penugasan"
      emptyDesc="Pengaduan yang ditugaskan ke Anda akan tampil di sini." />
  );
}
