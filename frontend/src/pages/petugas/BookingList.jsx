import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../../services/api';
import { formatRupiah, formatStatusBadge, formatDateIndonesia, formatTimeShort } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import { Search, Eye, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PetugasBookingList() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, [filterStatus, filterDate]);

  useEffect(() => {
    if (selectedBooking) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedBooking]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterDate) params.tanggal = filterDate;

      const res = await bookingService.getAllBookings(params);
      const list = Array.isArray(res.data?.data) ? res.data.data : (res.data?.data?.bookings || []);
      setBookings(list);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      toast.error('Gagal mengambil daftar booking');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = (id, newStatus, kode) => {
    const meta = {
      dikonfirmasi: {
        title: 'Konfirmasi Pembayaran',
        message: `Apakah Anda yakin ingin mengonfirmasi pembayaran untuk ${kode || `#${id}`}?`,
        confirmText: 'Konfirmasi',
        variant: 'primary',
      },
      selesai: {
        title: 'Selesaikan Sesi',
        message: `Apakah Anda yakin ingin menandai selesai untuk ${kode || `#${id}`}?`,
        confirmText: 'Selesai Main',
        variant: 'primary',
      },
      dibatalkan: {
        title: 'Batalkan Booking',
        message: `Apakah Anda yakin ingin membatalkan booking ${kode || `#${id}`}?`,
        confirmText: 'Ya, Batalkan',
        variant: 'danger',
      },
    }[newStatus] || {
      title: 'Konfirmasi Status',
      message: `Ubah status booking ${kode || `#${id}`}?`,
      confirmText: 'Lanjutkan',
      variant: 'primary',
    };

    setConfirmAction({ id, newStatus, ...meta });
  };

  const executeUpdateStatus = async () => {
    if (!confirmAction) return;
    const { id, newStatus } = confirmAction;
    setProcessingId(id);
    try {
      await bookingService.updateBookingStatus(id, newStatus);
      toast.success(`Status booking berhasil diubah ke "${newStatus}"`);
      setConfirmAction(null);
      fetchBookings();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal mengubah status booking';
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  const safeBookings = Array.isArray(bookings) ? bookings : [];
  const filteredBookings = safeBookings.filter((b) => {
    const q = (searchQuery || '').toLowerCase();
    const kode = (b.kode_booking || `#${b.id}`).toLowerCase();
    const penyewa = (b.nama_penyewa || b.penyewa_nama || b.user_nama || '').toLowerCase();
    const lapangan = (b.nama_lapangan || b.lapangan_nama || '').toLowerCase();
    const hp = (b.no_hp || b.penyewa_nohp || '');

    return (
      kode.includes(q) ||
      penyewa.includes(q) ||
      lapangan.includes(q) ||
      hp.includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Operasional</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Manajemen Booking Lapangan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Konfirmasi pembayaran, perbarui status bermain, atau batalkan pesanan
          </p>
        </div>
        <Link
          to="/petugas/booking-baru"
          className="inline-block bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors self-start sm:self-auto"
        >
          + Buat Booking Baru
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 border border-stone-300/80 flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode booking, nama penyewa, nomor HP, atau lapangan..."
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
          />
          {filterDate && (
            <button
              onClick={() => setFilterDate('')}
              className="text-xs text-rose-600 hover:underline px-1 cursor-pointer"
            >
              Reset Tgl
            </button>
          )}

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816] cursor-pointer bg-white"
          >
            <option value="all">Semua Status</option>
            <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
            <option value="dikonfirmasi">Dikonfirmasi (Lunas)</option>
            <option value="selesai">Selesai Main</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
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
            title="Belum Ada Data Booking"
            description="Tidak ada data pemesanan lapangan yang cocok dengan kriteria filter saat ini."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.16em] text-stone-500 bg-[#F6F5F1]/60 whitespace-nowrap">
                  <th className="py-3.5 px-4 font-medium">Kode Booking</th>
                  <th className="py-3.5 px-4 font-medium">Penyewa</th>
                  <th className="py-3.5 px-4 font-medium">Lapangan</th>
                  <th className="py-3.5 px-4 font-medium">Jadwal Main</th>
                  <th className="py-3.5 px-4 font-medium">Total Biaya</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {filteredBookings.map((b) => {
                  const badge = formatStatusBadge(b.status);
                  const isProcessing = processingId === b.id;

                  return (
                    <tr key={b.id} className="hover:bg-[#F6F5F1]/50 transition-colors whitespace-nowrap">
                      <td className="py-3.5 px-4 font-mono text-xs text-[#181816]">
                        {b.kode_booking || `#${b.id}`}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#181816]">
                        {b.nama_penyewa || b.user_nama || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-stone-700">
                        {b.nama_lapangan || b.lapangan_nama || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-stone-600">
                        <span className="font-medium text-[#181816]">
                          {formatDateIndonesia(b.tanggal)}
                        </span>
                        <span className="text-stone-400 mx-1.5">·</span>
                        <span>
                          {formatTimeShort(b.jam_mulai)}–{formatTimeShort(b.jam_selesai)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#181816]">
                        {formatRupiah(b.total_biaya)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-0.5 text-[11px] font-medium border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-[#181816] border-b border-stone-300 hover:border-[#181816] pb-0.5 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Detail</span>
                          </button>

                          <Link
                            to={`/booking/bukti/${b.id}`}
                            className="text-xs text-stone-600 hover:text-[#181816] border-b border-stone-300 hover:border-[#181816] pb-0.5"
                          >
                            Cetak
                          </Link>

                          {b.status === 'menunggu_pembayaran' && (
                            <>
                              <button
                                onClick={() => handleUpdateStatus(b.id, 'dikonfirmasi', b.kode_booking)}
                                disabled={isProcessing}
                                className="px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] bg-[#181816] hover:bg-stone-800 text-white cursor-pointer disabled:opacity-50"
                              >
                                Konfirmasi
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(b.id, 'dibatalkan', b.kode_booking)}
                                disabled={isProcessing}
                                className="text-xs text-rose-600 hover:text-rose-800 border-b border-rose-200 hover:border-rose-600 pb-0.5 cursor-pointer disabled:opacity-50"
                              >
                                Batal
                              </button>
                            </>
                          )}

                          {b.status === 'dikonfirmasi' && (
                            <button
                              onClick={() => handleUpdateStatus(b.id, 'selesai', b.kode_booking)}
                              disabled={isProcessing}
                              className="px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] bg-[#181816] hover:bg-stone-800 text-white cursor-pointer disabled:opacity-50"
                            >
                              Selesai Main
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

      {/* Modal Detail Booking */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white border border-stone-300 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">
                  {selectedBooking.kode_booking || `#${selectedBooking.id}`}
                </p>
                <h3 className="font-serif text-2xl text-[#181816] mt-0.5">Detail Pemesanan</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="text-stone-400 hover:text-[#181816] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100">
                <span className="text-stone-500">Nama Penyewa (Akun)</span>
                <span className="font-medium text-[#181816] text-right">
                  {selectedBooking.nama_penyewa || selectedBooking.user_nama || '-'}
                </span>
              </div>

              {selectedBooking.catatan && (
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100">
                  <span className="text-stone-500">Catatan Penyewa</span>
                  <span className="font-medium text-[#181816] text-right">
                    {selectedBooking.catatan}
                  </span>
                </div>
              )}

              <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100">
                <span className="text-stone-500">Nomor HP User</span>
                <span className="font-mono text-[#181816] text-right">
                  {selectedBooking.no_hp || selectedBooking.penyewa_nohp || '-'}
                </span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100">
                <span className="text-stone-500">Lapangan Disewa</span>
                <span className="font-medium text-[#181816] text-right">
                  {selectedBooking.nama_lapangan || selectedBooking.lapangan_nama || '-'} (
                  {selectedBooking.nama_jenis || selectedBooking.jenis_nama || '-'})
                </span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100">
                <span className="text-stone-500">Jadwal Main</span>
                <span className="font-medium text-[#181816] text-right">
                  {formatDateIndonesia(selectedBooking.tanggal)} ·{' '}
                  {formatTimeShort(selectedBooking.jam_mulai)} –{' '}
                  {formatTimeShort(selectedBooking.jam_selesai)} ({selectedBooking.durasi_jam} jam)
                </span>
              </div>

              <div className="flex justify-between items-center gap-4 py-1.5 border-b border-stone-100">
                <span className="text-stone-500">Status Pembayaran</span>
                <span
                  className={`px-2.5 py-0.5 text-[11px] font-medium border ${
                    formatStatusBadge(selectedBooking.status).color
                  }`}
                >
                  {formatStatusBadge(selectedBooking.status).label}
                </span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100">
                <span className="text-stone-500">Metode Pembayaran</span>
                <span className="font-medium text-[#181816] text-right">
                  {selectedBooking.metode_pembayaran || 'Cash (Bayar di Loket)'}
                </span>
              </div>

              {Number(selectedBooking.diskon || 0) > 0 && (
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-100 text-emerald-700">
                  <span>Voucher ({selectedBooking.kode_voucher})</span>
                  <span>- {formatRupiah(selectedBooking.diskon)}</span>
                </div>
              )}

              <div className="flex justify-between items-baseline pt-2">
                <span className="text-stone-500 uppercase tracking-[0.14em] text-[10px]">
                  Total Biaya
                </span>
                <span className="font-serif text-2xl text-[#181816]">
                  {formatRupiah(selectedBooking.total_biaya)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
              <Link
                to={`/booking/bukti/${selectedBooking.id}`}
                className="px-4 py-2 text-xs border border-stone-300 text-[#181816] hover:border-[#181816]"
              >
                Cetak Bukti
              </Link>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="px-5 py-2 text-xs uppercase tracking-[0.16em] bg-[#181816] text-white hover:bg-stone-800 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmText={confirmAction?.confirmText}
        variant={confirmAction?.variant}
        loading={Boolean(processingId)}
        onConfirm={executeUpdateStatus}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
