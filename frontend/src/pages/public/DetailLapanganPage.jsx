import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, getFieldStatusBadge } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const getImgUrl = (path) => {
  if (!path) return '/futsal-arena.jpg';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads')) return `http://localhost:5000${path}`;
  return `http://localhost:5000/uploads/lapangan/${path}`;
};

export default function DetailLapanganPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [lapangan, setLapangan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/lapangan/${id}`);
        if (res.data?.success) {
          setLapangan(res.data.data);
          setActiveSlide(0);
        }
      } catch (err) {
        toast.error('Lapangan tidak ditemukan');
        navigate('/lapangan');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#F6F5F1] flex items-center justify-center">
        <LoadingSpinner text="Memuat informasi lapangan..." />
      </div>
    );
  }

  if (!lapangan) return null;

  const statusBadge = getFieldStatusBadge(lapangan.status);
  const tariffs = lapangan.tarif || [];
  const fasilitasList = Array.isArray(lapangan.fasilitas) ? lapangan.fasilitas : [];

  const weekdaySiang = tariffs.find((t) => t.tipe_hari === 'weekday' && t.pakai_lampu === 0);
  const weekdayMalam = tariffs.find((t) => t.tipe_hari === 'weekday' && t.pakai_lampu === 1);
  const weekendSiang = tariffs.find((t) => t.tipe_hari === 'weekend' && t.pakai_lampu === 0);
  const weekendMalam = tariffs.find((t) => t.tipe_hari === 'weekend' && t.pakai_lampu === 1);

  const images =
    Array.isArray(lapangan.gambar_list) && lapangan.gambar_list.length > 0
      ? lapangan.gambar_list.map(getImgUrl)
      : [getImgUrl(lapangan.gambar)];

  const handlePrev = () => {
    setActiveSlide((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] py-12 sm:py-16 px-6 sm:px-10 font-sans">
      <div className="max-w-[1160px] mx-auto space-y-12">
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between pb-6 border-b border-stone-300/80">
          <Link
            to="/lapangan"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Katalog</span>
          </Link>
          <span className="text-[11px] uppercase tracking-[0.18em] text-stone-600 border border-stone-300 px-3 py-1 bg-white">
            {statusBadge.label}
          </span>
        </div>

        {/* Main Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Photo Carousel */}
          <div className="lg:col-span-6 space-y-3">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-200 border border-stone-300/60 group">
              <img
                src={images[activeSlide] || images[0]}
                alt={`${lapangan.nama} - ${activeSlide + 1}`}
                className="w-full h-full object-cover transition-all duration-300"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src =
                    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=900&q=85';
                }}
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Foto sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Foto berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/70 text-white text-[10px] font-mono tracking-wider">
                    {activeSlide + 1} / {images.length}
                  </div>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className={`aspect-[4/3] overflow-hidden border transition-all cursor-pointer ${
                      activeSlide === idx
                        ? 'border-[#181816] ring-1 ring-[#181816]'
                        : 'border-stone-300 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Specifications */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                {lapangan.jenis_nama || lapangan.nama_jenis || 'Arena Olahraga'}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#181816] leading-tight">
                {lapangan.nama}
              </h1>
              {fasilitasList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {fasilitasList.map((f) => (
                    <span
                      key={f}
                      className="px-2.5 py-1 text-[11px] bg-white border border-stone-300 text-stone-700"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6 py-6 border-t border-b border-stone-300/80">
              <div>
                <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
                  Jam Operasional
                </span>
                <p className="font-serif text-2xl text-[#181816] mt-1">
                  {lapangan.jam_buka?.slice(0, 5)} – {lapangan.jam_tutup?.slice(0, 5)} WIB
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
                  Mulai Tarif Lampu
                </span>
                <p className="font-serif text-2xl text-[#181816] mt-1">
                  {lapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'} WIB
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
                  Tarif Mulai Dari
                </span>
                <p className="font-serif text-3xl text-[#181816] mt-1">
                  {formatRupiah(weekdaySiang?.harga_per_jam || 0)}{' '}
                  <span className="text-xs font-sans text-stone-500">/ jam</span>
                </p>
              </div>

              {!isAdmin && (
                lapangan.status === 'aktif' ? (
                  <Link
                    to={`/booking/jadwal/${lapangan.id}`}
                    className="inline-block px-8 py-3.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] text-center transition-colors"
                  >
                    Pesan Jam Sekarang
                  </Link>
                ) : (
                  <button
                    disabled
                    className="inline-block px-8 py-3.5 bg-stone-300 text-stone-500 text-xs uppercase tracking-[0.2em] text-center cursor-not-allowed"
                  >
                    Dalam Perbaikan
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* Tariff Matrix */}
        <div className="bg-white border border-stone-300/80 p-8 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 border-b border-stone-200">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                Struktur Biaya
              </p>
              <h2 className="font-serif text-3xl font-normal text-[#181816] mt-1">
                Matriks Tarif Resmi
              </h2>
            </div>
            <p className="text-xs text-stone-500">
              Dihitung otomatis berdasarkan tipe hari dan penggunaan penerangan arena.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-xs uppercase tracking-[0.18em] text-stone-500 pb-2 border-b border-stone-200">
                Hari Kerja (Senin – Jumat)
              </h3>
              <div className="flex items-center justify-between text-sm py-1">
                <span className="text-stone-600">Sesi Siang (Tanpa Lampu)</span>
                <span className="font-medium text-[#181816]">
                  {weekdaySiang ? `${formatRupiah(weekdaySiang.harga_per_jam)} / jam` : 'Belum diatur'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm py-1">
                <span className="text-stone-600">Sesi Malam (Dengan Lampu)</span>
                <span className="font-medium text-[#181816]">
                  {weekdayMalam ? `${formatRupiah(weekdayMalam.harga_per_jam)} / jam` : 'Belum diatur'}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xs uppercase tracking-[0.18em] text-stone-500 pb-2 border-b border-stone-200">
                Akhir Pekan (Sabtu – Minggu)
              </h3>
              <div className="flex items-center justify-between text-sm py-1">
                <span className="text-stone-600">Sesi Siang (Tanpa Lampu)</span>
                <span className="font-medium text-[#181816]">
                  {weekendSiang ? `${formatRupiah(weekendSiang.harga_per_jam)} / jam` : 'Belum diatur'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm py-1">
                <span className="text-stone-600">Sesi Malam (Dengan Lampu)</span>
                <span className="font-medium text-[#181816]">
                  {weekendMalam ? `${formatRupiah(weekendMalam.harga_per_jam)} / jam` : 'Belum diatur'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Specifications & Arena Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white border border-stone-300/80 p-8 sm:p-10 space-y-6">
            <div className="pb-4 border-b border-stone-200">
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                Spesifikasi
              </p>
              <h2 className="font-serif text-3xl font-normal text-[#181816] mt-1">
                Standar &amp; Fasilitas Arena
              </h2>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="flex justify-between py-2 border-b border-stone-100">
                <span className="text-stone-500">Cabang Olahraga</span>
                <span className="font-medium text-[#181816]">
                  {lapangan.jenis_nama || lapangan.nama_jenis || 'Olahraga'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-stone-100">
                <span className="text-stone-500">Sistem Pencahayaan</span>
                <span className="font-medium text-[#181816]">LED Floodlight Anti-Glare</span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-stone-100">
                <span className="text-stone-500 flex-shrink-0">Fasilitas Pendukung</span>
                <span className="font-medium text-[#181816] text-right">
                  {fasilitasList.length > 0 ? fasilitasList.join(', ') : 'Ruang Ganti, Tribun, Parkir'}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-stone-500">Sistem Reservasi</span>
                <span className="font-medium text-[#181816]">Slot Real-Time Per Jam</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#141413] text-[#F5F4F0] p-8 sm:p-10 space-y-6">
            <div className="pb-4 border-b border-white/15">
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-400">
                Panduan Penyewa
              </p>
              <h2 className="font-serif text-3xl font-normal text-white mt-1">
                Ketentuan Penggunaan
              </h2>
            </div>

            <ul className="space-y-3.5 text-xs sm:text-sm text-stone-300 leading-relaxed">
              <li className="flex gap-3">
                <span className="font-mono text-stone-500">01</span>
                <span>Harap hadir 15 menit sebelum sesi dimulai untuk verifikasi kode booking kepada petugas.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-stone-500">02</span>
                <span>Gunakan alas kaki yang sesuai dengan permukaan arena untuk menjaga kualitas lapangan.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-stone-500">03</span>
                <span>Tarif malam otomatis berlaku mulai pukul {lapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'} WIB hingga jam tutup.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-stone-500">04</span>
                <span>Pembatalan hanya dapat dilakukan sebelum status pemesanan dikonfirmasi oleh petugas.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom CTA */}
        {!isAdmin && (
          <div className="bg-white border border-stone-300/80 p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                Ketersediaan Langsung
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#181816] mt-1">
                Lihat slot jam kosong untuk {lapangan.nama}
              </h3>
            </div>
            {lapangan.status === 'aktif' ? (
              <Link
                to={`/booking/jadwal/${lapangan.id}`}
                className="inline-block px-8 py-3.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] text-center transition-colors self-start sm:self-auto"
              >
                Cek Jadwal &amp; Pesan
              </Link>
            ) : (
              <button
                disabled
                className="inline-block px-8 py-3.5 bg-stone-300 text-stone-500 text-xs uppercase tracking-[0.2em] text-center cursor-not-allowed self-start sm:self-auto"
              >
                Dalam Perbaikan
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
