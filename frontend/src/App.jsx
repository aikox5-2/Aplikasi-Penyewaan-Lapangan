import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import AOS from 'aos';
import { useAuth } from './context/AuthContext';

// Public Layout Components
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import DaftarLapanganPage from './pages/public/DaftarLapanganPage';
import DetailLapanganPage from './pages/public/DetailLapanganPage';
import JadwalLapanganPage from './pages/public/JadwalLapanganPage';
import PembayaranPage from './pages/public/PembayaranPage';
import BuktiBookingPage from './pages/public/BuktiBookingPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Protected Layout
import AppLayout from './layouts/AppLayout';

// Penyewa Pages
import PenyewaDashboard from './pages/penyewa/Dashboard';
import CariBooking from './pages/penyewa/CariBooking';
import RiwayatBooking from './pages/penyewa/RiwayatBooking';
import ProfilePage from './pages/ProfilePage';

// Petugas Pages
import PetugasDashboard from './pages/petugas/Dashboard';
import PetugasBookingList from './pages/petugas/BookingList';
import PetugasBuatBooking from './pages/petugas/BuatBooking';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminLapangan from './pages/admin/Lapangan';
import AdminJenisLapangan from './pages/admin/JenisLapangan';
import AdminTarif from './pages/admin/Tarif';
import AdminUsers from './pages/admin/Users';
import AdminRekapPendapatan from './pages/admin/RekapPendapatan';
import AdminAuditLog from './pages/admin/AuditLog';
import AdminVoucher from './pages/admin/Voucher';

// Route Guard Component
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'petugas') return <Navigate to="/petugas/dashboard" replace />;
    return <Navigate to="/penyewa/dashboard" replace />;
  }

  return children;
}

// Single Public Layout Wrapper (Solves duplicate Navbar problem)
function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    AOS.refresh();
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <Routes>
      {/* PUBLIC ROUTES (Single Navbar and Footer rendered by PublicLayout) */}
      <Route
        path="/"
        element={
          <PublicLayout>
            <LandingPage />
          </PublicLayout>
        }
      />
      <Route
        path="/lapangan"
        element={
          <PublicLayout>
            <DaftarLapanganPage />
          </PublicLayout>
        }
      />
      <Route
        path="/lapangan/:id"
        element={
          <PublicLayout>
            <DetailLapanganPage />
          </PublicLayout>
        }
      />
      <Route
        path="/booking/jadwal/:lapanganId"
        element={
          <PublicLayout>
            <JadwalLapanganPage />
          </PublicLayout>
        }
      />
      <Route
        path="/booking/pembayaran/:id"
        element={<PembayaranPage />}
      />
      <Route
        path="/booking/bukti/:id"
        element={<BuktiBookingPage />}
      />

      {/* AUTH ROUTES (Standalone without Navbar & Footer) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* PENYEWA PROTECTED ROUTES */}
      <Route
        path="/penyewa"
        element={
          <ProtectedRoute allowedRoles={['penyewa']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/penyewa/dashboard" replace />} />
        <Route path="dashboard" element={<PenyewaDashboard />} />
        <Route path="booking" element={<CariBooking />} />
        <Route path="riwayat" element={<RiwayatBooking />} />
      </Route>

      {/* SHARED AUTHENTICATED PROFILE ROUTE */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={['penyewa', 'petugas', 'admin']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ProfilePage />} />
      </Route>

      {/* PETUGAS PROTECTED ROUTES */}
      <Route
        path="/petugas"
        element={
          <ProtectedRoute allowedRoles={['petugas']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/petugas/dashboard" replace />} />
        <Route path="dashboard" element={<PetugasDashboard />} />
        <Route path="booking" element={<PetugasBookingList />} />
        <Route path="booking-baru" element={<PetugasBuatBooking />} />
      </Route>

      {/* ADMIN PROTECTED ROUTES */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="lapangan" element={<AdminLapangan />} />
        <Route path="jenis-lapangan" element={<AdminJenisLapangan />} />
        <Route path="tarif" element={<AdminTarif />} />
        <Route path="voucher" element={<AdminVoucher />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="pendapatan" element={<AdminRekapPendapatan />} />
        <Route path="audit-log" element={<AdminAuditLog />} />
      </Route>

      {/* FALLBACK REDIRECT */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
