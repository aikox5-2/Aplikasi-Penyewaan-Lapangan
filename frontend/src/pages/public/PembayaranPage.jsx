import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api, { voucherService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ArrowLeft, Banknote, Building2, QrCode, Smartphone, Ticket, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const PAYMENT_GROUPS = [
  {
    group: 'Tunai di Lokasi',
    items: [
      {
        id: 'Cash (Bayar di Loket)',
        label: 'Cash',
        desc: 'Bayar langsung di kasir / loket arena sebelum sesi bermain dimulai',
        icon: Banknote,
      },
    ],
  },
  {
    group: 'Transfer Bank Indonesia',
    items: [
      {
        id: 'Transfer Bank BCA',
        label: 'Bank BCA',
        desc: 'No. Rekening: 8830 1234 5678 (a.n. Bemberno Arena)',
        icon: Building2,
      },
      {
        id: 'Transfer Bank Mandiri',
        label: 'Bank Mandiri',
        desc: 'No. Rekening: 1370 0098 7654 3 (a.n. Bemberno Arena)',
        icon: Building2,
      },
      {
        id: 'Transfer Bank BRI',
        label: 'Bank BRI',
        desc: 'No. Rekening: 0021 0100 4567 508 (a.n. Bemberno Arena)',
        icon: Building2,
      },
      {
        id: 'Transfer Bank BNI',
        label: 'Bank BNI',
        desc: 'No. Rekening: 0192 8374 65 (a.n. Bemberno Arena)',
        icon: Building2,
      },
      {
        id: 'Transfer Bank BSI',
        label: 'Bank BSI',
        desc: 'No. Rekening: 7123 4567 89 (a.n. Bemberno Arena)',
        icon: Building2,
      },
    ],
  },
  {
    group: 'Pembayaran Instan & QRIS',
    items: [
      {
        id: 'QRIS (All Payment)',
        label: 'QRIS',
        desc: 'Scan QRIS melalui aplikasi bank atau e-wallet mana saja',
        icon: QrCode,
      },
      {
        id: 'E-Wallet (GoPay / OVO / DANA)',
        label: 'E-Wallet (GoPay / OVO / DANA)',
        desc: 'Pembayaran instan melalui dompet digital pilihan Anda',
        icon: Smartphone,
      },
    ],
  },
];

export default function PembayaranPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  if (user?.role === 'admin') {
    return (
      <div className="min-h-screen bg-[#F6F5F1] text-[#181816] flex flex-col items-center justify-center p-6 text-center font-sans">
        <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Akses Dibatasi</p>
        <h2 className="font-serif text-3xl text-[#181816] mt-2">
          Pembayaran Khusus Penyewa &amp; Petugas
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

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState('Cash (Bayar di Loket)');

  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [checkingVoucher, setCheckingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/booking/${id}`);
        if (res.data?.success) {
          const data = res.data.data;
          setBooking(data);
          if (data.metode_pembayaran) {
            setSelectedMethod(data.metode_pembayaran);
          }
          if (data.kode_voucher) {
            setVoucherCode(data.kode_voucher);
            setAppliedVoucher({
              voucher: { kode: data.kode_voucher },
              diskon: Number(data.diskon || 0),
              total_akhir: Number(data.total_biaya || 0),
            });
          }
        }
      } catch (err) {
        toast.error('Data booking tidak ditemukan');
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex items-center justify-center">
        <LoadingSpinner text="Memuat halaman pembayaran..." />
      </div>
    );
  }

  if (!booking) return null;

  const subtotal = Number(booking.subtotal ?? booking.total_biaya ?? 0);
  const diskon = appliedVoucher ? Number(appliedVoucher.diskon || 0) : 0;
  const totalAkhir = Math.max(0, subtotal - diskon);

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) {
      toast.error('Masukkan kode voucher terlebih dahulu');
      return;
    }
    try {
      setCheckingVoucher(true);
      const res = await voucherService.cek({
        kode: voucherCode.trim(),
        subtotal,
      });
      if (res.data?.success) {
        setAppliedVoucher(res.data.data);
        toast.success(res.data.message || 'Voucher berhasil diterapkan!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Voucher tidak valid');
      setAppliedVoucher(null);
    } finally {
      setCheckingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode('');
  };

  const handleConfirmPayment = async () => {
    if (!selectedMethod) {
      toast.error('Pilih metode pembayaran terlebih dahulu');
      return;
    }
    try {
      setSubmitting(true);
      await api.patch(`/booking/${booking.id}/pembayaran`, {
        metode_pembayaran: selectedMethod,
        kode_voucher: appliedVoucher ? appliedVoucher.voucher?.kode : null,
      });
      toast.success('Metode pembayaran disimpan!');
      navigate(`/booking/bukti/${booking.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan metode pembayaran');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] py-10 sm:py-14 px-5 sm:px-8 font-sans">
      <div className="max-w-[1040px] mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-300/80">
          <div>
            <Link
              to={backPath}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </Link>
            <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
              Bemberno · Checkout Reservasi
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
              Pilih Metode Pembayaran
            </h1>
          </div>

          <div className="text-left sm:text-right">
            <span className="text-[10px] uppercase tracking-[0.18em] text-stone-400 block">
              Kode Booking
            </span>
            <span className="font-mono text-sm font-semibold text-[#181816]">
              {booking.kode_booking}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Payment Methods */}
          <div className="lg:col-span-7 space-y-6">
            {PAYMENT_GROUPS.map((grp) => (
              <div key={grp.group} className="bg-white border border-stone-300/80 p-6 space-y-4">
                <h2 className="text-[11px] uppercase tracking-[0.2em] text-stone-500 pb-2 border-b border-stone-200">
                  {grp.group}
                </h2>
                <div className="space-y-2.5">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const isSelected = selectedMethod === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedMethod(item.id)}
                        className={`w-full text-left p-4 border transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                          isSelected
                            ? 'bg-[#181816] text-white border-[#181816]'
                            : 'bg-white text-[#181816] border-stone-300/80 hover:border-[#181816]'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <Icon
                            className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                              isSelected ? 'text-stone-300' : 'text-stone-500'
                            }`}
                          />
                          <div>
                            <p className="text-sm font-medium">{item.label}</p>
                            <p
                              className={`text-xs mt-0.5 ${
                                isSelected ? 'text-stone-300' : 'text-stone-500'
                              }`}
                            >
                              {item.desc}
                            </p>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 border flex items-center justify-center flex-shrink-0 mt-0.5 ${
                            isSelected
                              ? 'border-white bg-white text-[#181816]'
                              : 'border-stone-300'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Price Breakdown + Voucher */}
          <div className="lg:col-span-5 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6 lg:sticky lg:top-8">
            <div className="pb-4 border-b border-stone-200">
              <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">
                Rincian Tagihan
              </p>
              <h2 className="font-serif text-2xl font-normal text-[#181816] mt-1">
                Ringkasan Pembayaran
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-stone-500">Lapangan</span>
                <span className="font-medium text-[#181816] text-right">
                  {booking.lapangan_nama}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500">Tanggal Main</span>
                <span className="font-medium text-[#181816]">{formatDateIndo(booking.tanggal)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500">Jam Bermain</span>
                <span className="font-mono font-medium text-[#181816]">
                  {booking.jam_mulai?.slice(0, 5)} – {booking.jam_selesai?.slice(0, 5)} WIB
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500">Durasi</span>
                <span className="font-medium text-[#181816]">{booking.durasi_jam} Jam</span>
              </div>
            </div>

            {/* Voucher Column */}
            <div className="pt-4 border-t border-stone-200 space-y-2.5">
              <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-stone-600">
                <Ticket className="w-3.5 h-3.5" />
                <span>Kode Voucher (Jika Ada)</span>
              </label>

              {appliedVoucher ? (
                <div className="flex items-center justify-between p-3 bg-[#F6F5F1] border border-stone-300 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-[#181816]">
                      {appliedVoucher.voucher?.kode}
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      Hemat {formatRupiah(diskon)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveVoucher}
                    className="text-xs text-rose-600 hover:text-rose-800 border-b border-rose-300 cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode voucher..."
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    disabled={checkingVoucher}
                    className="px-4 py-2 text-xs uppercase tracking-[0.14em] bg-stone-900 hover:bg-stone-800 text-white cursor-pointer disabled:opacity-50"
                  >
                    {checkingVoucher ? '...' : 'Pakai'}
                  </button>
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="pt-4 border-t border-stone-200 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">Subtotal Sewa ({booking.durasi_jam} Jam)</span>
                <span className="font-medium text-[#181816]">{formatRupiah(subtotal)}</span>
              </div>
              {diskon > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Diskon Voucher</span>
                  <span>- {formatRupiah(diskon)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-3 border-t border-stone-200">
                <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500">
                  Total Pembayaran
                </span>
                <span className="font-serif text-3xl text-[#181816]">
                  {formatRupiah(totalAkhir)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={submitting}
              className="w-full py-3.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Memproses...' : 'Lanjutkan & Lihat Bukti Booking'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
