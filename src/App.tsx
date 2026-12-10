import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import ProtectedRoute from '@/routes/ProtectedRoute';
import DashboardShell from '@/layouts/DashboardShell';
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import { PetugasLoginPage, AdminLoginPage } from '@/pages/auth/StaffLoginPages';
import RegisterPage from '@/pages/RegisterPage';
import CategoriesPage from '@/pages/admin/CategoriesPage';
import OfficersPage from '@/pages/admin/OfficersPage';
import AssignmentsPage from '@/pages/admin/AssignmentsPage';
import AdminDashboardPage from '@/pages/admin/DashboardPage';
import AdminStatisticsPage from '@/pages/admin/StatisticsPage';
import AdminActivityLogsPage from '@/pages/admin/ActivityLogsPage';
import AdminComplaintsPage from '@/pages/admin/ComplaintsPage';
import AdminComplaintDetailPage from '@/pages/admin/ComplaintDetailPage';
import ProfilePage from '@/pages/ProfilePage';
import PelaporDashboardPage from '@/pages/pelapor/DashboardPage';
import PelaporComplaintsPage from '@/pages/pelapor/ComplaintsPage';
import PelaporCreateComplaintPage from '@/pages/pelapor/CreateComplaintPage';
import PelaporComplaintDetailPage from '@/pages/pelapor/ComplaintDetailPage';
import PetugasDashboardPage from '@/pages/petugas/DashboardPage';
import PetugasComplaintsPage from '@/pages/petugas/ComplaintsPage';
import PetugasComplaintDetailPage from '@/pages/petugas/ComplaintDetailPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/petugas" element={<PetugasLoginPage />} />
          <Route path="/login/admin" element={<AdminLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/pelapor"
            element={
              <ProtectedRoute role="pelapor">
                <DashboardShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<PelaporDashboardPage />} />
            <Route path="pengaduan" element={<PelaporComplaintsPage />} />
            <Route path="pengaduan/buat" element={<PelaporCreateComplaintPage />} />
            <Route path="pengaduan/:id" element={<PelaporComplaintDetailPage />} />
            <Route path="profil" element={<ProfilePage />} />
          </Route>

          <Route
            path="/petugas"
            element={
              <ProtectedRoute role="petugas">
                <DashboardShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<PetugasDashboardPage />} />
            <Route path="pengaduan" element={<PetugasComplaintsPage />} />
            <Route path="pengaduan/:id" element={<PetugasComplaintDetailPage />} />
            <Route path="profil" element={<ProfilePage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute role="super_admin">
                <DashboardShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="pengaduan" element={<AdminComplaintsPage />} />
            <Route path="pengaduan/:id" element={<AdminComplaintDetailPage />} />
            <Route path="kategori" element={<CategoriesPage />} />
            <Route path="petugas" element={<OfficersPage />} />
            <Route path="penugasan" element={<AssignmentsPage />} />
            <Route path="statistik" element={<AdminStatisticsPage />} />
            <Route path="aktivitas" element={<AdminActivityLogsPage />} />
            <Route path="profil" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
