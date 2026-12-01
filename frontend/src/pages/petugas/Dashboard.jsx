import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { statsService, bookingService } from '../../services/api';
import { formatRupiah, formatStatusBadge, formatTimeShort } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import toast from 'react-hot-toast';

export default function DashboardPetugas() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    booking_hari_ini: 0,
    menunggu_konfirmasi: 0,
    dikonfirmasi_hari_ini: 0,
    pendapatan_hari_ini: 0,
  });
  const [todayBookings, setTodayBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const [statsRes, bookingsRes] = await Promise.all([
        statsService.getDashboard(),
        bookingService.getAllBookings({ tanggal: today }),
      ]);

      if (statsRes.data?.data) {
        setStats(statsRes.data.data);
      }
      const list = Array.isArray(bookingsRes.data?.data)
        ? bookingsRes.data.data
        : bookingsRes.data?.data?.bookings || [];
      setTodayBookings(list);
    } catch (err) {
      console.error('Error fetching petugas dashboard:', err);
      toast.error('Gagal memuat ringkasan petugas');
      setTodayBookings([]);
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
            Manajemen Petugas
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Kelola data Sewa, Konfirmasi, Pendapatan, Dan Jadwal Harian.
          </p>
        </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Booking Hari Ini
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.booking_hari_ini || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Jadwal main hari ini</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Perlu Konfirmasi
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.menunggu_konfirmasi || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Status menunggu bayar</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Dikonfirmasi
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.dikonfirmasi_hari_ini || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Siap menggunakan lapangan</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Pendapatan Hari Ini
          </span>
          <p className="font-serif text-2xl sm:text-3xl text-[#181816] mt-2 truncate">
            {formatRupiah(stats.pendapatan_hari_ini || 0)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Dari booking valid hari ini</p>
        </div>
      </div>

      {/* Today's Schedule Table */}
      <div className="bg-white border border-stone-300/80 p-6 sm:p-8">
        <div className="flex items-center justify-between pb-5 mb-5 border-b border-stone-200">
          <div>
            <h2 className="font-serif text-2xl text-[#181816]">Jadwal Penggunaan Hari Ini</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Daftar reservasi yang dijadwalkan pada hari ini
            </p>
          </div>
          <Link
            to="/petugas/booking"
            className="text-xs uppercase tracking-[0.16em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-0.5"
          >
            Semua Data
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : todayBookings.length === 0 ? (
          <EmptyState
            title="Belum Ada Booking Hari Ini"
            description="Tidak ada reservasi lapangan untuk tanggal hari ini."
            actionText="Input Booking Offline"
            actionLink="/petugas/booking-baru"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500">
                  <th className="py-3 px-3 font-medium">Kode</th>
                  <th className="py-3 px-3 font-medium">Penyewa</th>
                  <th className="py-3 px-3 font-medium">Lapangan</th>
                  <th className="py-3 px-3 font-medium">Jam Main</th>
                  <th className="py-3 px-3 font-medium">Total</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {todayBookings.map((b) => {
                  const badge = formatStatusBadge(b.status);
                  return (
                    <tr key={b.id} className="hover:bg-[#F6F5F1]/60 transition-colors">
                      <td className="py-3.5 px-3 font-mono text-xs text-[#181816]">
                        {b.kode_booking || `#${b.id}`}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-[#181816]">{b.nama_penyewa || b.user_nama}</p>
                        <p className="text-[11px] text-stone-400">{b.no_hp || '-'}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-[#181816]">{b.nama_lapangan}</p>
                        <p className="text-[11px] text-stone-400">{b.nama_jenis || 'Olahraga'}</p>
                      </td>
                      <td className="py-3.5 px-3 text-stone-600 text-xs whitespace-nowrap">
                        {formatTimeShort(b.jam_mulai)} – {formatTimeShort(b.jam_selesai)} ({b.durasi_jam} jam)
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#181816] whitespace-nowrap">
                        {formatRupiah(b.total_biaya)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 text-[11px] font-medium border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <Link
                          to={`/booking/bukti/${b.id}`}
                          className="text-[11px] uppercase tracking-[0.14em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-0.5"
                        >
                          Lihat
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
