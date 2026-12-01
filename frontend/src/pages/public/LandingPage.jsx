import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, getFieldStatusBadge } from '../../utils/formatters';
import { motion } from 'framer-motion';

export default function LandingPage() {
  const [lapanganList, setLapanganList] = useState([]);
  const [jenisList, setJenisList] = useState([]);
  const [loading, setLoading] = useState(true);

  const bookingSteps = [
    {
      step: '01',
      title: 'Pilih Arena',
      desc: 'Telusuri katalog fasilitas berdasarkan cabang olahraga, jam operasional, dan tarif yang sesuai.',
    },
    {
      step: '02',
      title: 'Tentukan Waktu',
      desc: 'Lihat ketersediaan slot per jam secara langsung dan pilih sesi bermain tanpa risiko bentrok jadwal.',
    },
    {
      step: '03',
      title: 'Kalkulasi Transparan',
      desc: 'Sistem menghitung otomatis tarif siang, tarif lampu malam, serta penyesuaian hari kerja dan akhir pekan.',
    },
    {
      step: '04',
      title: 'Konfirmasi & Main',
      desc: 'Terima bukti reservasi resmi lengkap dengan kode booking unik untuk ditunjukkan kepada petugas arena.',
    },
  ];

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const [lapRes, jenRes] = await Promise.all([
          api.get('/lapangan'),
          api.get('/jenis-lapangan'),
        ]);
        if (lapRes.data?.success) {
          setLapanganList(lapRes.data.data.slice(0, 6));
        }
        if (jenRes.data?.success) {
          setJenisList(Array.isArray(jenRes.data.data) ? jenRes.data.data : []);
        }
      } catch (err) {
        console.error('Failed to load lapangan', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  return (
    <div className="bg-[#F6F5F1] text-[#181816] font-sans">
      {/* FULL-BLEED VIDEO BACKGROUND HERO */}
      <section className="relative h-screen min-h-[640px] max-h-[1000px] w-full overflow-hidden bg-[#111110]">
        {/* Autoplay YouTube Background Video (cropped to hide title, CC, and controls) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
          <iframe
            src="https://www.youtube.com/embed/jGZo4a_cRWw?autoplay=1&mute=1&loop=1&playlist=jGZo4a_cRWw&controls=0&showinfo=0&rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&disablekb=1&fs=0&playsinline=1"
            title="Bemberno Arena Video"
            allow="autoplay; encrypted-media"
            tabIndex={-1}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.78vh] min-w-full h-[56.25vw] min-h-full scale-[1.38] border-0 pointer-events-none"
          />
        </div>

        {/* Dark Scrim for Editorial Typography Legibility */}
        <div className="absolute inset-0 bg-black/50 pointer-events-none" />

        {/* Centered Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6 pointer-events-none"
        >
          <h1 className="font-serif text-4xl sm:text-6xl lg:text-[4.25rem] font-normal tracking-tight text-white leading-[1.08]">
            Ruang. Ritme. Prestasi.
          </h1>
          <p className="mt-5 max-w-md text-xs sm:text-[13px] text-white/85 font-light leading-relaxed tracking-wide">
            Reservasi arena olahraga terpadu — dirancang untuk kepastian jadwal, kenyamanan bermain, dan standar fasilitas terbaik.
          </p>
          <Link
            to="/lapangan"
            className="pointer-events-auto mt-8 inline-block px-8 py-3 border border-white/65 text-white text-xs sm:text-[13px] font-serif italic tracking-wider hover:bg-white hover:text-[#111110] transition-all duration-300"
          >
            Jelajahi Lapangan
          </Link>
        </motion.div>
      </section>

      {/* EDITORIAL PHILOSOPHY / ABOUT */}
      <section id="tentang" className="py-24 sm:py-32 bg-[#F6F5F1] text-[#181816]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Visual Column */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-200">
                <img
                  src="/minisoccer-arena.jpg"
                  alt="Standar Arena Bemberno"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src =
                      'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=900&q=85';
                  }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-stone-500">
                <span>Standar Fasilitas</span>
                <span>07:00 — 23:00 WIB</span>
              </div>
            </div>

            {/* Right Editorial Column */}
            <div className="lg:col-span-7 space-y-8">
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                01 — Tentang Bemberno
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-normal leading-[1.18] text-[#181816]">
                Pengalaman reservasi lapangan yang tenang, terstruktur, dan bebas dari bentrok jadwal.
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed max-w-2xl">
                Bemberno menghadirkan sistem pemesanan arena olahraga secara waktu nyata. Setiap sesi diverifikasi langsung di tingkat basis data, memastikan transparansi tarif siang maupun malam serta kepastian waktu bermain bagi setiap penyewa.
              </p>

              {/* Two Architectural Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="border-l border-stone-300 pl-4 space-y-1.5">
                  <h3 className="font-serif text-xl text-[#181816]">Kepastian Slot Real-Time</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Penguncian transaksi otomatis mencegah pemesanan ganda pada jam dan lapangan yang sama.
                  </p>
                </div>
                <div className="border-l border-stone-300 pl-4 space-y-1.5">
                  <h3 className="font-serif text-xl text-[#181816]">Tarif Dinamis Transparan</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Kalkulasi otomatis untuk sesi siang, tarif penerangan malam, serta hari kerja dan akhir pekan.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-8 border-t border-stone-300/80">
                <div>
                  <p className="font-serif text-3xl sm:text-4xl text-[#181816]">
                    {String(jenisList.length || 0).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-stone-500 mt-1">
                    Cabang Olahraga
                  </p>
                </div>
                <div>
                  <p className="font-serif text-3xl sm:text-4xl text-[#181816]">16 Jam</p>
                  <p className="text-[11px] uppercase tracking-wider text-stone-500 mt-1">
                    Operasional Harian
                  </p>
                </div>
                <div>
                  <p className="font-serif text-3xl sm:text-4xl text-[#181816]">100%</p>
                  <p className="text-[11px] uppercase tracking-wider text-stone-500 mt-1">
                    Anti-Overlap Slot
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPORT CATEGORIES INDEX */}
      <section className="py-20 sm:py-24 bg-[#EFECE6] border-t border-stone-300/60">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                Disiplin Olahraga
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-2">
                Pilihan Cabang Tersedia
              </h2>
            </div>
            <Link
              to="/lapangan"
              className="text-xs uppercase tracking-[0.18em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-1 self-start sm:self-auto transition-colors"
            >
              Lihat Semua Katalog
            </Link>
          </div>

          <div className="divide-y divide-stone-300/80 border-t border-b border-stone-300/80">
            {jenisList.map((item, idx) => (
              <Link
                key={item.id}
                to={`/lapangan?jenis_id=${item.id}`}
                className="group grid grid-cols-12 items-center py-5 sm:py-6 hover:px-2 transition-all duration-300"
              >
                <span className="col-span-2 sm:col-span-1 text-xs font-mono text-stone-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="col-span-10 sm:col-span-4 font-serif text-xl sm:text-2xl text-[#181816] group-hover:italic transition-all">
                  {item.nama}
                </span>
                <span className="col-span-10 col-start-3 sm:col-span-5 sm:col-start-auto text-xs sm:text-sm text-stone-600 mt-1 sm:mt-0">
                  {Number(item.total_lapangan || 0) > 0
                    ? `${item.total_lapangan} arena tersedia untuk reservasi`
                    : 'Cabang olahraga terdaftar di sistem'}
                </span>
                <span className="hidden sm:block sm:col-span-2 text-right text-xs uppercase tracking-[0.15em] text-stone-500 group-hover:text-[#181816] transition-colors">
                  Cek Jadwal &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED ARENAS */}
      <section className="py-24 sm:py-32 bg-[#F6F5F1]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
                Koleksi Arena
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-2">
                Lapangan Siap Dipesan
              </h2>
            </div>
            <Link
              to="/lapangan"
              className="text-xs uppercase tracking-[0.18em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-1 self-start sm:self-auto transition-colors"
            >
              Semua Fasilitas
            </Link>
          </div>

          {loading ? (
            <div className="py-20 flex justify-center">
              <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : lapanganList.length === 0 ? (
            <div className="py-20 text-center border border-stone-300/80 bg-white/50">
              <h3 className="font-serif text-2xl text-[#181816]">Belum Ada Lapangan Aktif</h3>
              <p className="text-xs text-stone-500 mt-2 max-w-sm mx-auto">
                Data lapangan belum tersedia saat ini. Silakan periksa kembali beberapa saat lagi.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {lapanganList.map((lap, idx) => {
                const statusBadge = getFieldStatusBadge(lap.status);
                const fallbackImages = [
                  '/futsal-arena.jpg',
                  '/minisoccer-arena.jpg',
                  '/badminton-court.jpg',
                ];
                const imgSrc = lap.gambar
                  ? lap.gambar.startsWith('/uploads')
                    ? `http://localhost:5000${lap.gambar}`
                    : `http://localhost:5000/uploads/lapangan/${lap.gambar}`
                  : fallbackImages[idx % fallbackImages.length];

                return (
                  <article key={lap.id} className="group flex flex-col">
                    <Link
                      to={`/lapangan/${lap.id}`}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-stone-200 block"
                    >
                      <img
                        src={imgSrc}
                        alt={lap.nama}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src =
                            'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80';
                        }}
                      />
                    </Link>

                    <div className="pt-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-stone-500">
                          <span>{lap.nama_jenis || 'Olahraga'}</span>
                          <span>{statusBadge.label}</span>
                        </div>
                        <h3 className="font-serif text-2xl text-[#181816] mt-1.5 group-hover:italic transition-all">
                          <Link to={`/lapangan/${lap.id}`}>{lap.nama}</Link>
                        </h3>
                        <p className="text-xs text-stone-500 mt-2">
                          Operasional {lap.jam_buka?.slice(0, 5)} – {lap.jam_tutup?.slice(0, 5)} WIB
                          {lap.jam_mulai_lampu ? ` · Tarif lampu ${lap.jam_mulai_lampu.slice(0, 5)} WIB` : ''}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-stone-300/70 flex items-center justify-between">
                        <span className="text-sm font-medium text-[#181816]">
                          {formatRupiah(lap.harga_mulai_per_jam ?? lap.min_harga ?? 0)}{' '}
                          <span className="text-xs font-normal text-stone-500">/ jam</span>
                        </span>
                        <Link
                          to={`/lapangan/${lap.id}`}
                          className="text-xs uppercase tracking-[0.16em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-0.5 transition-colors"
                        >
                          Lihat Detail
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* HOW TO BOOK - EDITORIAL DARK SECTION */}
      <section id="cara-booking" className="py-24 sm:py-32 bg-[#141413] text-[#F5F4F0]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
          <div className="max-w-xl mb-16">
            <p className="text-[11px] uppercase tracking-[0.22em] text-stone-400">
              Alur Pemesanan
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-white mt-2 leading-tight">
              Empat tahap sederhana menuju arena pilihan Anda.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {bookingSteps.map((item) => (
              <div key={item.step} className="pt-6 border-t border-white/15 space-y-3">
                <span className="text-xs font-mono text-stone-500">{item.step}</span>
                <h3 className="font-serif text-2xl text-white font-normal">{item.title}</h3>
                <p className="text-xs text-stone-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 pt-12 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <p className="font-serif text-2xl sm:text-3xl text-white font-normal">
              Siap menentukan jadwal bermain Anda hari ini?
            </p>
            <Link
              to="/lapangan"
              className="inline-block px-8 py-3.5 border border-white/50 text-white text-xs uppercase tracking-[0.2em] hover:bg-white hover:text-[#111110] transition-all duration-300 self-start sm:self-auto"
            >
              Lihat Ketersediaan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
