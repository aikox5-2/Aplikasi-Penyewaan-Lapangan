import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../../services/api';
import { formatRupiah, formatStatusBadge, formatDateIndonesia, formatTimeShort } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import {
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function RiwayatBookingPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancelingId, setCancelingId] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await bookingService.getMyBookings();
      const list = Array.isArray(res.data?.data) ? res.data.data : (res.data?.data?.bookings || []);
      setBookings(list);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      toast.error('Gagal memuat riwayat booking');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = (id, kode) => {
    setConfirmCancel({ id, kode });
  };

  const executeCancelBooking = async () => {
    if (!confirmCancel) return;
    setCancelingId(confirmCancel.id);
    try {
      await bookingService.cancelBooking(confirmCancel.id);
      toast.success('Booking berhasil dibatalkan');
      setConfirmCancel(null);
      fetchBookings();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal membatalkan booking';
      toast.error(msg);
    } finally {
      setCancelingId(null);
    }
  };

  const safeBookings = Array.isArray(bookings) ? bookings : [];
  const filteredBookings = safeBookings.filter((b) => {
    const matchStatus = filterStatus === 'all' || b.status === filterStatus;
    const q = searchQuery.toLowerCase();
    const namaLap = (b.nama_lapangan || b.lapangan_nama || '').toLowerCase();
    const kode = (b.kode_booking || `#${b.id}`).toLowerCase();
    const tgl = (b.tanggal || '');
    const matchQuery = namaLap.includes(q) || kode.includes(q) || tgl.includes(q);
    return matchStatus && matchQuery;
  });

  const handleDownloadReport = () => {
    if (filteredBookings.length === 0) {
      toast.error('Tidak ada data riwayat untuk diunduh.');
      return;
    }

    const headers = ['Kode Booking', 'Lapangan', 'Jenis', 'Tanggal Main', 'Jam Mulai', 'Jam Selesai', 'Durasi (Jam)', 'Metode Pembayaran', 'Total Biaya', 'Status'];
    const rows = filteredBookings.map((b) => [
      b.kode_booking || `#${b.id}`,
      `"${(b.lapangan_nama || b.nama_lapangan || '-').replace(/"/g, '""')}"`,
      `"${(b.jenis_nama || b.nama_jenis || '-').replace(/"/g, '""')}"`,
      formatDateIndonesia(b.tanggal),
      formatTimeShort(b.jam_mulai),
      formatTimeShort(b.jam_selesai),
      b.durasi_jam || 0,
      `"${(b.metode_pembayaran || 'Cash').replace(/"/g, '""')}"`,
      b.total_biaya || 0,
      b.status || '-'
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `riwayat-booking-saya.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Laporan riwayat booking berhasil diunduh!');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Arsip Penyewa</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Riwayat Pemesanan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Daftar lengkap transaksi sewa lapangan yang pernah Anda pesan
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-2 bg-white border border-stone-300 hover:border-[#181816] text-[#181816] px-4 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Unduh Laporan</span>
          </button>
          <Link
            to="/lapangan"
            className="inline-block bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors"
          >
            Pesan Lapangan
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 border border-stone-300/80 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode booking atau nama lapangan..."
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'menunggu_pembayaran', label: 'Menunggu' },
            { id: 'dikonfirmasi', label: 'Dikonfirmasi' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'dibatalkan', label: 'Dibatalkan' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3.5 py-2 text-xs whitespace-nowrap transition-colors cursor-pointer border ${
                filterStatus === tab.id
                  ? 'bg-[#181816] text-white border-[#181816]'
                  : 'bg-[#F6F5F1] text-stone-600 border-stone-300 hover:border-[#181816]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            title="Tidak Ada Riwayat Pemesanan"
            description={
              searchQuery || filterStatus !== 'all'
                ? 'Tidak ditemukan booking yang sesuai dengan filter pencarian.'
                : 'Anda belum memiliki transaksi pemesanan lapangan.'
            }
            actionText={searchQuery || filterStatus !== 'all' ? null : 'Mulai Pesan Lapangan'}
            actionLink={searchQuery || filterStatus !== 'all' ? null : '/lapangan'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500 bg-[#F6F5F1]/60">
                  <th className="py-3.5 px-5 font-medium">Kode Booking</th>
                  <th className="py-3.5 px-5 font-medium">Lapangan</th>
                  <th className="py-3.5 px-5 font-medium">Tanggal Main</th>
                  <th className="py-3.5 px-5 font-medium">Jam &amp; Durasi</th>
                  <th className="py-3.5 px-5 font-medium">Total Biaya</th>
                  <th className="py-3.5 px-5 font-medium">Status</th>
                  <th className="py-3.5 px-5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {filteredBookings.map((b) => {
                  const badge = formatStatusBadge(b.status);
                  const isPending = b.status === 'menunggu_pembayaran';
                  return (
                    <tr key={b.id} className="hover:bg-[#F6F5F1]/50 transition-colors">
                      <td className="py-4 px-5 font-mono text-xs text-[#181816]">
                        {b.kode_booking || `#${b.id}`}
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-medium text-[#181816]">{b.lapangan_nama || b.nama_lapangan || '-'}</p>
                        <p className="text-[11px] text-stone-400">{b.jenis_nama || b.nama_jenis || 'Olahraga'}</p>
                      </td>
                      <td className="py-4 px-5 text-stone-600 text-xs whitespace-nowrap">
                        {formatDateIndonesia(b.tanggal)}
                      </td>
                      <td className="py-4 px-5 text-stone-600 text-xs whitespace-nowrap">
                        {formatTimeShort(b.jam_mulai)} – {formatTimeShort(b.jam_selesai)} ({b.durasi_jam} jam)
                      </td>
                      <td className="py-4 px-5 font-medium text-[#181816] whitespace-nowrap">
                        {formatRupiah(b.total_biaya)}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 text-[11px] font-medium border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-3">
                          {isPending && (
                            <Link
                              to={`/booking/pembayaran/${b.id}`}
                              className="text-[11px] uppercase tracking-[0.14em] text-amber-700 border-b border-amber-300 hover:border-amber-700 pb-0.5"
                            >
                              Ganti Bayar
                            </Link>
                          )}

                          <Link
                            to={`/booking/bukti/${b.id}`}
                            className="text-[11px] uppercase tracking-[0.14em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-0.5"
                          >
                            Detail
                          </Link>

                          {isPending && (
                            <button
                              onClick={() => handleCancelBooking(b.id, b.kode_booking)}
                              disabled={cancelingId === b.id}
                              className="text-xs text-rose-600 hover:text-rose-800 border-b border-rose-200 hover:border-rose-600 pb-0.5 cursor-pointer disabled:opacity-50"
                            >
                              Batalkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmCancel)}
        title="Batalkan Pesanan"
        message={`Yakin ingin membatalkan pesanan ${confirmCancel?.kode || `#${confirmCancel?.id}`}?`}
        confirmText="Ya, Batalkan"
        variant="danger"
        loading={Boolean(cancelingId)}
        onConfirm={executeCancelBooking}
        onCancel={() => setConfirmCancel(null)}
      />
    </div>
  );
}
