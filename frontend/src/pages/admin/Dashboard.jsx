import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { statsService } from '../../services/api';
import { formatRupiah, formatStatusBadge, formatDateIndonesia, formatTimeShort } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import toast from 'react-hot-toast';

export default function DashboardAdmin() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_lapangan: 0,
    total_booking: 0,
    total_pendapatan: 0,
    booking_per_status: [],
    recent_bookings: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await statsService.getDashboard();
      if (res.data?.data) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching admin stats:', err);
      toast.error('Gagal memuat ringkasan admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Dashboard Utama</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Manajemen Admin
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Kelola data Pendapatan, Booking, Total Lapangan, Total Pengguna , Pesanan, Dan Aksi Cepat.
          </p>
        </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Pendapatan
          </span>
          <p className="font-serif text-2xl sm:text-3xl text-[#181816] mt-2 truncate">
            {formatRupiah(stats.total_pendapatan || 0)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Booking konfirmasi &amp; selesai</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Booking
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.total_booking || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Seluruh status pemesanan</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Lapangan
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.total_lapangan || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Fasilitas terdaftar</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Pengguna
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.total_users || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Penyewa, petugas, admin</p>
        </div>
      </div>

      {/* Distribution Status & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 border border-stone-300/80">
          <h2 className="font-serif text-xl text-[#181816] pb-3 mb-4 border-b border-stone-200">
            Distribusi Status Booking
          </h2>
          {!stats.booking_per_status || stats.booking_per_status.length === 0 ? (
            <p className="text-xs text-stone-400 py-6 text-center">Belum ada data pemesanan.</p>
          ) : (
            <div className="space-y-3">
              {stats.booking_per_status.map((item, idx) => {
                const badge = formatStatusBadge(item.status);
                return (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-stone-100 last:border-0">
                    <span className={`px-2.5 py-0.5 text-[11px] font-medium border ${badge.color}`}>
                      {badge.label}
                    </span>
                    <span className="text-xs font-medium text-[#181816]">{item.count} pesanan</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white p-6 border border-stone-300/80">
          <h2 className="font-serif text-xl text-[#181816] pb-3 mb-4 border-b border-stone-200">
            Akses Cepat Pengelolaan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/admin/tarif"
              className="p-4 border border-stone-200 hover:border-[#181816] transition-colors flex items-center justify-between group"
            >
              <div>
                <p className="font-medium text-[#181816] text-sm">Kelola Tarif Lapangan</p>
                <p className="text-xs text-stone-500 mt-0.5">Atur harga weekday, weekend &amp; lampu</p>
              </div>
              <span className="text-xs text-stone-400 group-hover:text-[#181816]">&rarr;</span>
            </Link>

            <Link
              to="/admin/lapangan"
              className="p-4 border border-stone-200 hover:border-[#181816] transition-colors flex items-center justify-between group"
            >
              <div>
                <p className="font-medium text-[#181816] text-sm">Master Lapangan</p>
                <p className="text-xs text-stone-500 mt-0.5">Tambah &amp; atur jam operasional</p>
              </div>
              <span className="text-xs text-stone-400 group-hover:text-[#181816]">&rarr;</span>
            </Link>

            <Link
              to="/admin/pendapatan"
              className="p-4 border border-stone-200 hover:border-[#181816] transition-colors flex items-center justify-between group"
            >
              <div>
                <p className="font-medium text-[#181816] text-sm">Rekap Pendapatan</p>
                <p className="text-xs text-stone-500 mt-0.5">Laporan omset &amp; ekspor data</p>
              </div>
              <span className="text-xs text-stone-400 group-hover:text-[#181816]">&rarr;</span>
            </Link>

            <Link
              to="/admin/audit-log"
              className="p-4 border border-stone-200 hover:border-[#181816] transition-colors flex items-center justify-between group"
            >
              <div>
                <p className="font-medium text-[#181816] text-sm">Audit Log Aktivitas</p>
                <p className="text-xs text-stone-500 mt-0.5">Pantau jejak audit transaksi sistem</p>
              </div>
              <span className="text-xs text-stone-400 group-hover:text-[#181816]">&rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
