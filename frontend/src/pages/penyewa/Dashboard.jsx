import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingService, statsService } from '../../services/api';
import { formatRupiah, formatStatusBadge, formatDateIndonesia, formatTimeShort } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import toast from 'react-hot-toast';

export default function DashboardPenyewa() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total_booking: 0,
    booking_aktif: 0,
    booking_selesai: 0,
    total_pengeluaran: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        statsService.getDashboard(),
        bookingService.getMyBookings(),
      ]);

      if (statsRes.data?.data) {
        setStats(statsRes.data.data);
      }
      const list = Array.isArray(bookingsRes.data?.data)
        ? bookingsRes.data.data
        : bookingsRes.data?.data?.bookings || [];
      setRecentBookings(list.slice(0, 5));
    } catch (err) {
      console.error('Error fetching penyewa dashboard:', err);
      toast.error('Gagal memuat ringkasan dashboard');
      setRecentBookings([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header Banner */}
      <div className="bg-[#141413] text-white p-7 sm:p-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-400">
            Area Penyewa
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-white">
            Selamat Datang, {user?.nama}
          </h1>
          <p className="text-xs text-stone-400 max-w-xl leading-relaxed">
            Pantau jadwal sewa lapangan olahraga Anda, cek status konfirmasi, atau pesan sesi baru.
          </p>
        </div>
        <Link
          to="/penyewa/booking"
          className="inline-block px-7 py-3 bg-white text-[#111110] hover:bg-stone-200 text-xs uppercase tracking-[0.18em] transition-colors self-start sm:self-auto"
        >
          Pesan Lapangan
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Booking
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.total_booking || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Keseluruhan pesanan</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Booking Aktif
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.booking_aktif || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Menunggu / Dikonfirmasi</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Selesai Main
          </span>
          <p className="font-serif text-3xl sm:text-4xl text-[#181816] mt-2">
            {stats.booking_selesai || 0}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Jadwal telah selesai</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Pengeluaran
          </span>
          <p className="font-serif text-2xl sm:text-3xl text-[#181816] mt-2 truncate">
            {formatRupiah(stats.total_pengeluaran || 0)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Status konfirmasi / selesai</p>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-white border border-stone-300/80 p-6 sm:p-8">
        <div className="flex items-center justify-between pb-5 mb-5 border-b border-stone-200">
          <div>
            <h2 className="font-serif text-2xl text-[#181816]">Pesanan Lapangan Terbaru</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Daftar reservasi yang Anda lakukan baru-baru ini
            </p>
          </div>
          <Link
            to="/penyewa/riwayat"
            className="text-xs uppercase tracking-[0.16em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-0.5"
          >
            Lihat Semua
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : recentBookings.length === 0 ? (
          <EmptyState
            title="Belum Ada Booking"
            description="Anda belum memiliki riwayat pemesanan lapangan olahraga."
            actionText="Pesan Lapangan Sekarang"
            actionLink="/lapangan"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500">
                  <th className="py-3 px-3 font-medium">Kode</th>
                  <th className="py-3 px-3 font-medium">Lapangan</th>
                  <th className="py-3 px-3 font-medium">Tanggal</th>
                  <th className="py-3 px-3 font-medium">Jam / Durasi</th>
                  <th className="py-3 px-3 font-medium">Total</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {recentBookings.map((b) => {
                  const badge = formatStatusBadge(b.status);
                  return (
                    <tr key={b.id} className="hover:bg-[#F6F5F1]/60 transition-colors">
                      <td className="py-3.5 px-3 font-mono text-xs text-[#181816]">
                        {b.kode_booking || `#${b.id}`}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-[#181816]">{b.lapangan_nama || b.nama_lapangan || '-'}</p>
                        <p className="text-[11px] text-stone-400">{b.jenis_nama || b.nama_jenis || 'Olahraga'}</p>
                      </td>
                      <td className="py-3.5 px-3 text-stone-600 text-xs whitespace-nowrap">
                        {formatDateIndonesia(b.tanggal)}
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
                          Detail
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
