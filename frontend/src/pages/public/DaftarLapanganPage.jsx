import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, getFieldStatusBadge } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { Search } from 'lucide-react';

export default function DaftarLapanganPage() {
  const [searchParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const [lapanganList, setLapanganList] = useState([]);
  const [jenisList, setJenisList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedJenis, setSelectedJenis] = useState(searchParams.get('jenis_id') || '');
  const [selectedStatus, setSelectedStatus] = useState('aktif');

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const res = await api.get('/jenis-lapangan');
        if (res.data?.success) setJenisList(res.data.data);
      } catch (e) {}
    };
    fetchMetadata();
  }, []);

  const fetchLapangan = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedJenis) params.append('jenis_id', selectedJenis);
      if (selectedStatus) params.append('status', selectedStatus);

      const res = await api.get(`/lapangan?${params.toString()}`);
      if (res.data?.success) {
        setLapanganList(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLapangan();
  }, [selectedJenis, selectedStatus]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLapangan();
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] py-14 sm:py-20 px-6 sm:px-10 font-sans">
      <div className="max-w-[1280px] mx-auto space-y-12">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-300/80">
          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
              Katalog Arena
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#181816] tracking-tight">
              Pilih Lapangan Olahraga
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-stone-600 max-w-md leading-relaxed">
            Telusuri fasilitas olahraga yang tersedia berdasarkan cabang, jam operasional, dan ketersediaan slot secara langsung.
          </p>
        </div>

        {/* Minimalist Filter & Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="bg-white border border-stone-300/80 p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4"
        >
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Cari nama lapangan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#F6F5F1] border border-stone-300/80 text-xs text-[#181816] placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-[#181816] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedJenis}
              onChange={(e) => setSelectedJenis(e.target.value)}
              className="px-3.5 py-2.5 bg-[#F6F5F1] border border-stone-300/80 text-xs text-[#181816] focus:outline-none focus:border-[#181816] cursor-pointer"
            >
              <option value="">Semua Cabang Olahraga</option>
              {jenisList.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3.5 py-2.5 bg-[#F6F5F1] border border-stone-300/80 text-xs text-[#181816] focus:outline-none focus:border-[#181816] cursor-pointer"
            >
              <option value="aktif">Hanya Lapangan Aktif</option>
              <option value="">Semua Status</option>
              <option value="nonaktif">Nonaktif</option>
            </select>

            <button
              type="submit"
              className="px-6 py-2.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              Terapkan
            </button>
          </div>
        </form>

        {/* Lapangan Grid */}
        {loading ? (
          <div className="py-24 flex justify-center">
            <LoadingSpinner text="Memuat daftar lapangan..." />
          </div>
        ) : lapanganList.length === 0 ? (
          <div className="bg-white border border-stone-300/80 p-12">
            <EmptyState
              title="Tidak Ada Lapangan Ditemukan"
              description="Coba ubah kata kunci pencarian atau ganti filter cabang olahraga."
            />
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

                      <div className="flex items-center gap-4">
                        <Link
                          to={`/lapangan/${lap.id}`}
                          className="text-xs uppercase tracking-[0.14em] text-stone-500 hover:text-[#181816] transition-colors"
                        >
                          Detail
                        </Link>
                        {!isAdmin && (
                          lap.status === 'aktif' ? (
                            <Link
                              to={`/booking/jadwal/${lap.id}`}
                              className="text-xs uppercase tracking-[0.14em] text-[#181816] border-b border-[#181816]/40 hover:border-[#181816] pb-0.5 transition-colors"
                            >
                              Pesan Jam
                            </Link>
                          ) : (
                            <span className="text-xs uppercase tracking-[0.14em] text-amber-700 font-medium">
                              Dalam Perbaikan
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
