import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { AdminRoute, GuestOnlyRoute, UserRoute } from './routes/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout/PublicLayout';
import UserLayout from './layouts/UserLayout/UserLayout';
import AdminLayout from './layouts/AdminLayout/AdminLayout';

import HomePage from './pages/public/HomePage';
import ProfilDesaPage from './pages/public/ProfilDesaPage';
import BeritaPage from './pages/public/BeritaPage';
import EdukasiPage from './pages/public/EdukasiPage';
import PostDetailPage from './pages/public/PostDetailPage';
import MarketPublicPage from './pages/public/MarketPublicPage';
import DemografiPublicPage from './pages/public/DemografiPublicPage';
import KeuanganPublicPage from './pages/public/KeuanganPublicPage';
import KontakPage from './pages/public/KontakPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import NotFoundPage from './pages/errors/NotFoundPage';

import UserDashboardPage from './pages/user/UserDashboardPage';
import UserProfilePage from './pages/user/UserProfilePage';
import UserESuratPage from './pages/user/UserESuratPage';
import UserEmergencyPage from './pages/user/UserEmergencyPage';
import UserEComplainPage from './pages/user/UserEComplainPage';
import UserMarketPage from './pages/user/UserMarketPage';
import UserEPajakPage from './pages/user/UserEPajakPage';
import UserStatistikPage from './pages/user/UserStatistikPage';
import UserRiwayatPage from './pages/user/UserRiwayatPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminWargaPage from './pages/admin/AdminWargaPage';
import AdminSuratPage from './pages/admin/AdminSuratPage';
import AdminEmergencyPage from './pages/admin/AdminEmergencyPage';
import AdminPengaduanPage from './pages/admin/AdminPengaduanPage';
import AdminMarketPage from './pages/admin/AdminMarketPage';
import AdminPostsPage from './pages/admin/AdminPostsPage';
import AdminDemografiPage from './pages/admin/AdminDemografiPage';
import AdminKeuanganPage from './pages/admin/AdminKeuanganPage';
import AdminProfilDesaPage from './pages/admin/AdminProfilDesaPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/profil-desa" element={<ProfilDesaPage />} />
              <Route path="/berita" element={<BeritaPage />} />
              <Route path="/edukasi" element={<EdukasiPage />} />
              <Route path="/artikel/:slug" element={<PostDetailPage />} />
              <Route path="/market" element={<MarketPublicPage />} />
              <Route path="/demografi" element={<DemografiPublicPage />} />
              <Route path="/keuangan" element={<KeuanganPublicPage />} />
              <Route path="/kontak" element={<KontakPage />} />
            </Route>

            {/* Auth Routes (Guest Only) */}
            <Route element={<GuestOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Citizen / User Protected Routes */}
            <Route element={<UserRoute />}>
              <Route path="/user" element={<UserLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<UserDashboardPage />} />
                <Route path="profil" element={<UserProfilePage />} />
                <Route path="e-surat" element={<UserESuratPage />} />
                <Route path="emergency" element={<UserEmergencyPage />} />
                <Route path="e-complain" element={<UserEComplainPage />} />
                <Route path="market" element={<UserMarketPage />} />
                <Route path="e-pajak" element={<UserEPajakPage />} />
                <Route path="statistik" element={<UserStatistikPage />} />
                <Route path="riwayat" element={<UserRiwayatPage />} />
              </Route>
            </Route>

            {/* Admin / Aparat Desa Protected Routes */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="warga" element={<AdminWargaPage />} />
                <Route path="surat" element={<AdminSuratPage />} />
                <Route path="emergency" element={<AdminEmergencyPage />} />
                <Route path="pengaduan" element={<AdminPengaduanPage />} />
                <Route path="market" element={<AdminMarketPage />} />
                <Route path="berita" element={<AdminPostsPage defaultCategory="berita" />} />
                <Route path="edukasi" element={<AdminPostsPage defaultCategory="edukasi" />} />
                <Route path="demografi" element={<AdminDemografiPage />} />
                <Route path="keuangan" element={<AdminKeuanganPage />} />
                <Route path="profil-desa" element={<AdminProfilDesaPage />} />
                <Route path="pengaturan" element={<AdminSettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

