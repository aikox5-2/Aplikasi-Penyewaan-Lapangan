import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  formatRupiah,
  formatDateIndo,
  formatDateTimeIndo,
  getBookingStatusBadge,
} from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Printer, ArrowLeft, Calendar, Clock, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';

const BuktiBookingPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  if (user?.role === 'admin') {
    return (
      <div className="min-h-screen bg-[#F6F5F1] text-[#181816] flex flex-col items-center justify-center p-6 text-center font-sans">
        <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Akses Dibatasi</p>
        <h2 className="font-serif text-3xl text-[#181816] mt-2">
          Bukti Booking Khusus Penyewa &amp; Petugas
        </h2>
        <Link
          to="/admin/dashboard"
          className="mt-6 px-6 py-2.5 bg-[#181816] text-white text-xs uppercase tracking-[0.16em]"
        >
          Kembali ke Dashboard Admin
        </Link>
      </div>
    );
  }

  const backPath =
    user?.role === 'penyewa'
      ? '/penyewa/riwayat'
      : user?.role === 'admin' || user?.role === 'petugas'
        ? '/petugas/booking'
        : '/';
  const backLabel =
    user?.role === 'penyewa'
      ? 'Kembali ke Riwayat Booking'
      : user?.role === 'admin' || user?.role === 'petugas'
        ? 'Kembali ke Kelola Booking'
        : 'Kembali ke Beranda';

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/booking/${id}`);
        if (res.data?.success) {
          setBooking(res.data.data);
        }
      } catch (err) {
        toast.error('Bukti booking tidak ditemukan.');
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex items-center justify-center">
        <LoadingSpinner text="Menyiapkan bukti booking..." />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex flex-col items-center justify-center p-6 text-center font-sans">
        <h2 className="font-serif text-2xl text-[#181816]">Bukti Booking Tidak Ditemukan</h2>
        <Link
          to="/"
          className="mt-4 px-5 py-2.5 bg-[#181816] text-white text-xs uppercase tracking-[0.16em]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const statusBadge = getBookingStatusBadge(booking.status);
  const subtotal = Number(booking.subtotal ?? booking.total_biaya ?? 0);
  const diskon = Number(booking.diskon ?? 0);

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] py-10 px-4 sm:px-6 flex flex-col items-center justify-center font-sans">
      {/* Top action bar (hidden on print) */}
      <div className="no-print max-w-xl w-full flex flex-wrap items-center justify-between gap-3 mb-5 text-xs">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </Link>

        <div className="flex items-center gap-2.5">
          {booking.status === 'menunggu_pembayaran' && (
            <Link
              to={`/booking/pembayaran/${booking.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-stone-300 hover:border-[#181816] text-[#181816] text-xs uppercase tracking-[0.14em] transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Ganti Metode Bayar</span>
            </Link>
          )}
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Bukti Booking</span>
          </button>
        </div>
      </div>

      {/* Editorial Receipt Card */}
      <div className="bg-white border border-stone-300/80 max-w-xl w-full p-8 sm:p-10 space-y-6 print:border-stone-300 print:p-6">
        {/* Header */}
        <div className="flex items-start justify-between pb-6 border-b border-[#181816]">
          <div>
            <span className="font-serif text-2xl tracking-[0.22em] uppercase text-[#181816] block">
              Bemberno
            </span>
            <p className="text-[11px] uppercase tracking-[0.16em] text-stone-500 mt-1">
              Bukti Reservasi Sewa Lapangan Resmi
            </p>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-stone-400 uppercase tracking-[0.18em] block">
              Kode Booking
            </span>
            <span className="font-mono font-semibold text-[#181816] text-sm sm:text-base mt-0.5 block">
              {booking.kode_booking}
            </span>
          </div>
        </div>

        {/* Status Banner */}
        <div className="p-4 bg-[#F6F5F1] border border-stone-300/80 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500 block">
              Status Pembayaran
            </span>
            <span className="text-xs sm:text-sm font-medium uppercase tracking-wider text-[#181816] mt-0.5 block">
              {statusBadge.label}
            </span>
          </div>
          <span className={`px-2.5 py-0.5 text-[11px] border ${statusBadge.color}`}>
            {statusBadge.label}
          </span>
        </div>

        {/* Rincian Fasilitas & Penyewa */}
        <div className="space-y-3 text-xs">
          <h3 className="text-[10px] uppercase tracking-[0.18em] text-stone-500 pb-2 border-b border-stone-200">
            Rincian Fasilitas &amp; Penyewa
          </h3>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-stone-400 block text-[11px]">Nama Penyewa</span>
              <p className="font-medium text-[#181816] text-sm mt-0.5">{booking.penyewa_nama}</p>
              <p className="text-[11px] text-stone-500">{booking.penyewa_nohp || '-'}</p>
              {booking.catatan && (
                <p className="text-[11px] text-[#181816] mt-1">
                  Catatan: <span className="font-medium">{booking.catatan}</span>
                </p>
              )}
            </div>

            <div>
              <span className="text-stone-400 block text-[11px]">Nama Lapangan</span>
              <p className="font-medium text-[#181816] text-sm mt-0.5">{booking.lapangan_nama}</p>
              <span className="px-2 py-0.5 border border-stone-300 text-[10px] uppercase tracking-wider text-stone-600 mt-1 inline-block">
                {booking.jenis_nama}
              </span>
            </div>
          </div>
        </div>

        {/* Waktu & Metode Pembayaran */}
        <div className="p-4 bg-[#F6F5F1] border border-stone-300/80 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-stone-600">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-stone-400" /> Tanggal Main
            </span>
            <span className="font-medium text-[#181816]">{formatDateIndo(booking.tanggal)}</span>
          </div>
          <div className="flex items-center justify-between text-stone-600">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-stone-400" /> Waktu Pemakaian
            </span>
            <span className="font-medium font-mono text-[#181816]">
              {booking.jam_mulai?.slice(0, 5)} – {booking.jam_selesai?.slice(0, 5)} WIB ({booking.durasi_jam} Jam)
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-600 pt-2 border-t border-stone-200">
            <span className="flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-stone-400" /> Metode Pembayaran
            </span>
            <span className="font-medium text-[#181816]">
              {booking.metode_pembayaran || 'Cash (Bayar di Loket)'}
            </span>
          </div>
        </div>

        {/* Rincian Biaya */}
        <div className="p-5 bg-[#141413] text-[#F5F4F0] space-y-3">
          {diskon > 0 && (
            <div className="space-y-1.5 pb-3 border-b border-white/15 text-xs">
              <div className="flex justify-between text-stone-300">
                <span>Subtotal Sewa</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Voucher ({booking.kode_voucher})</span>
                <span>- {formatRupiah(diskon)}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-stone-400 uppercase tracking-[0.18em] block">
                Total Tagihan Biaya
              </span>
              <p className="font-serif text-3xl text-white mt-0.5">
                {formatRupiah(booking.total_biaya)}
              </p>
            </div>

            <div className="text-right text-[11px] text-stone-400">
              <p>Dibuat pada</p>
              <p className="text-stone-200 mt-0.5">{formatDateTimeIndo(booking.created_at)}</p>
            </div>
          </div>
        </div>

        {/* Ketentuan */}
        <div className="text-[11px] text-stone-500 space-y-1 pt-2 border-t border-stone-200 leading-relaxed">
          <p className="font-medium text-[#181816] uppercase tracking-[0.14em] text-[10px]">
            Ketentuan Booking
          </p>
          <p>• Harap tunjukkan kode booking ini kepada petugas di lokasi lapangan sebelum jam bermain.</p>
          <p>• Selesaikan pembayaran sesuai metode yang dipilih agar status dikonfirmasi oleh petugas.</p>
          <p>• Pembatalan mandiri hanya dapat dilakukan selama status masih Menunggu Pembayaran.</p>
        </div>
      </div>
    </div>
  );
};

export default BuktiBookingPage;
