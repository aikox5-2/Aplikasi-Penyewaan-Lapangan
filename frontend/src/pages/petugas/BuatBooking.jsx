import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { Search, ArrowLeft, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const getFieldImage = (lap, idx = 0) => {
  const fallbackImages = ['/futsal-arena.jpg', '/minisoccer-arena.jpg', '/badminton-court.jpg'];
  const path = (Array.isArray(lap?.gambar_list) && lap.gambar_list[0]) || lap?.gambar;
  if (!path) return fallbackImages[idx % fallbackImages.length];
  if (path.startsWith('http')) return path;
  return path.startsWith('/uploads')
    ? `http://localhost:5000${path}`
    : `http://localhost:5000/uploads/lapangan/${path}`;
};

export default function PetugasBuatBooking() {
  const navigate = useNavigate();

  const [lapanganList, setLapanganList] = useState([]);
  const [jenisList, setJenisList] = useState([]);
  const [loadingFields, setLoadingFields] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedJenis, setSelectedJenis] = useState('');

  const [activeLapangan, setActiveLapangan] = useState(null);

  const getLocalToday = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState(getLocalToday);
  const [jadwalData, setJadwalData] = useState(null);
  const [loadingJadwal, setLoadingJadwal] = useState(false);
  const [selectedStart, setSelectedStart] = useState('');
  const [selectedEnd, setSelectedEnd] = useState('');
  const [selectedDuration, setSelectedDuration] = useState(1);
  const [catatanPenyewa, setCatatanPenyewa] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSlotPast = (slot) => {
    const todayStr = getLocalToday();
    if (selectedDate < todayStr) return true;
    if (selectedDate === todayStr) {
      const slotHour = parseInt(slot.jam_mulai.split(':')[0], 10);
      return slotHour <= new Date().getHours();
    }
    return false;
  };

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        setLoadingFields(true);
        const [lapRes, jenRes] = await Promise.all([
          api.get('/lapangan?status=aktif'),
          api.get('/jenis-lapangan'),
        ]);
        if (jenRes.data?.success) setJenisList(jenRes.data.data || []);
        if (lapRes.data?.success) setLapanganList(lapRes.data.data || []);
      } catch (err) {
        toast.error('Gagal memuat daftar lapangan');
      } finally {
        setLoadingFields(false);
      }
    };
    fetchInitial();
  }, []);

  useEffect(() => {
    if (!activeLapangan?.id || !selectedDate) return;

    const fetchJadwal = async () => {
      try {
        setLoadingJadwal(true);
        setSelectedStart('');
        setSelectedEnd('');
        const res = await api.get(`/booking/jadwal/${activeLapangan.id}?tanggal=${selectedDate}`);
        if (res.data?.success) {
          setJadwalData(res.data.data);
        }
      } catch {
        toast.error('Gagal memuat jadwal lapangan');
      } finally {
        setLoadingJadwal(false);
      }
    };
    fetchJadwal();
  }, [activeLapangan, selectedDate]);

  const filteredLapangan = lapanganList.filter((lap) => {
    const matchSearch = (lap.nama || '').toLowerCase().includes(search.toLowerCase());
    const matchJenis = !selectedJenis || String(lap.jenis_id) === String(selectedJenis);
    return matchSearch && matchJenis;
  });

  const applyDuration = (startSlotMulai, duration, slots) => {
    if (!startSlotMulai || !slots || slots.length === 0) {
      return { success: false, availableHours: 0 };
    }
    const startHr = parseInt(startSlotMulai.split(':')[0], 10);
    const targetEndHr = startHr + duration;

    let availableCount = 0;
    for (let h = startHr; h < targetEndHr; h++) {
      const matchSlot = slots.find((s) => parseInt(s.jam_mulai.split(':')[0], 10) === h);
      if (!matchSlot) {
        return { success: false, reason: 'closed', availableHours: availableCount };
      }
      if (matchSlot.status !== 'tersedia' || isSlotPast(matchSlot)) {
        return { success: false, reason: 'unavailable', unavailableSlot: matchSlot, availableHours: availableCount };
      }
      availableCount++;
    }

    const endStr = `${String(targetEndHr).padStart(2, '0')}:00`;
    return {
      success: true,
      start: startSlotMulai,
      end: endStr,
      duration,
      availableHours: availableCount,
    };
  };

  const handleDurationSelect = (newDuration) => {
    if (newDuration < 1) return;
    setSelectedDuration(newDuration);

    if (selectedStart && jadwalData?.slots) {
      const check = applyDuration(selectedStart, newDuration, jadwalData.slots);
      if (check.success) {
        setSelectedEnd(check.end);
        toast.success(`Durasi diatur ke ${newDuration} jam (${selectedStart.slice(0, 5)} - ${check.end.slice(0, 5)})`);
      } else {
        if (check.availableHours > 0) {
          const fallback = applyDuration(selectedStart, check.availableHours, jadwalData.slots);
          if (fallback.success) {
            setSelectedEnd(fallback.end);
            setSelectedDuration(check.availableHours);
          }
          toast.error(`Hanya ${check.availableHours} jam berurutan yang tersedia mulai pukul ${selectedStart.slice(0, 5)}`);
        } else {
          toast.error(`Slot berikutnya tidak tersedia untuk durasi ${newDuration} jam.`);
        }
      }
    }
  };

  const handleSlotClick = (slot) => {
    if (slot.status !== 'tersedia' || isSlotPast(slot)) return;

    const slotStartHr = parseInt(slot.jam_mulai.split(':')[0], 10);
    const slotEndHr = parseInt(slot.jam_selesai.split(':')[0], 10);

    // Jika user sudah memilih slot mulai dan mengklik slot lain yang lebih besar untuk memperpanjang rentang
    if (selectedStart && selectedEnd && jadwalData?.slots) {
      const curStartHr = parseInt(selectedStart.split(':')[0], 10);
      const curEndHr = parseInt(selectedEnd.split(':')[0], 10);

      if (slotEndHr > curStartHr && slotStartHr >= curStartHr) {
        if (slotEndHr !== curEndHr) {
          const targetDuration = slotEndHr - curStartHr;
          const check = applyDuration(selectedStart, targetDuration, jadwalData.slots);
          if (check.success) {
            setSelectedEnd(check.end);
            setSelectedDuration(targetDuration);
            return;
          } else {
            toast.error('Rentang jam terhalang slot yang sudah dibooking atau tutup.');
            return;
          }
        }
      }
    }

    // Jadikan slot ini sebagai jam mulai dengan durasi yang sedang aktif
    const check = applyDuration(slot.jam_mulai, selectedDuration, jadwalData?.slots || []);
    if (check.success) {
      setSelectedStart(slot.jam_mulai);
      setSelectedEnd(check.end);
    } else {
      if (check.availableHours > 0) {
        const fallback = applyDuration(slot.jam_mulai, check.availableHours, jadwalData.slots);
        setSelectedStart(slot.jam_mulai);
        setSelectedEnd(fallback.end);
        setSelectedDuration(check.availableHours);
        if (selectedDuration > check.availableHours) {
          toast.error(`Hanya tersedia ${check.availableHours} jam mulai pukul ${slot.jam_mulai.slice(0, 5)}`);
        }
      } else {
        setSelectedStart(slot.jam_mulai);
        setSelectedEnd(slot.jam_selesai);
        setSelectedDuration(1);
      }
    }
  };

  const calculatePreview = () => {
    if (!selectedStart || !selectedEnd || !jadwalData) return null;
    const startHr = parseInt(selectedStart.split(':')[0], 10);
    const endHr = parseInt(selectedEnd.split(':')[0], 10);
    const durasi = endHr - startHr;
    if (durasi <= 0) return null;

    const lampHr = parseInt((jadwalData.lapangan?.jam_mulai_lampu || '17:00').split(':')[0], 10);
    const day = new Date(selectedDate).getDay();
    const tipeHari = day === 0 || day === 6 ? 'weekend' : 'weekday';

    const tariffs = jadwalData.tarif || [];
    const slots = jadwalData.slots || [];
    const tSiang =
      tariffs.find((t) => t.tipe_hari === tipeHari && t.pakai_lampu === 0)?.harga_per_jam ||
      slots.find((s) => !s.is_malam && s.harga_per_jam)?.harga_per_jam ||
      0;
    const tMalam =
      tariffs.find((t) => t.tipe_hari === tipeHari && t.pakai_lampu === 1)?.harga_per_jam ||
      slots.find((s) => s.is_malam && s.harga_per_jam)?.harga_per_jam ||
      0;

    let jamSiang = 0;
    let jamMalam = 0;
    for (let h = startHr; h < endHr; h++) {
      if (h < lampHr) jamSiang++;
      else jamMalam++;
    }

    return {
      durasi,
      tipeHari,
      jamSiang,
      jamMalam,
      tSiang,
      tMalam,
      total: jamSiang * tSiang + jamMalam * tMalam,
    };
  };

  const preview = calculatePreview();

  const handleBookingSubmit = async () => {
    if (!selectedStart || !selectedEnd) {
      toast.error('Pilih slot jam terlebih dahulu.');
      return;
    }
    if (!catatanPenyewa.trim()) {
      toast.error('Masukkan catatan / nama penyewa terlebih dahulu.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.post('/booking', {
        lapangan_id: Number(activeLapangan.id),
        tanggal: selectedDate,
        jam_mulai: selectedStart.slice(0, 5),
        jam_selesai: selectedEnd.slice(0, 5),
        catatan: catatanPenyewa.trim(),
      });

      if (res.data?.success) {
        toast.success('Booking dibuat! Silakan pilih metode pembayaran.');
        navigate(`/booking/pembayaran/${res.data.data.id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses booking');
    } finally {
      setIsSubmitting(false);
    }
  };

  // VIEW 1: CARD GRID PILIH LAPANGAN
  if (!activeLapangan) {
    return (
      <div className="space-y-8">
        <div className="pb-6 border-b border-stone-300/80">
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Loket Arena</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Input Booking Baru
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Pilih salah satu lapangan di bawah ini untuk melihat slot jam kosong dan membuat pesanan
          </p>
        </div>

        <div className="bg-white border border-stone-300/80 p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama lapangan..."
              className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
            />
          </div>
          <select
            value={selectedJenis}
            onChange={(e) => setSelectedJenis(e.target.value)}
            className="px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] bg-white cursor-pointer"
          >
            <option value="">Semua Cabang Olahraga</option>
            {jenisList.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama}
              </option>
            ))}
          </select>
        </div>

        {loadingFields ? (
          <div className="py-20 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredLapangan.length === 0 ? (
          <div className="bg-white border border-stone-300/80 p-12 text-center text-xs text-stone-500">
            Tidak ada lapangan aktif yang sesuai.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLapangan.map((lap, idx) => (
              <button
                key={lap.id}
                type="button"
                onClick={() => setActiveLapangan(lap)}
                className="bg-white border border-stone-300/80 hover:border-[#181816] text-left transition-colors flex flex-col cursor-pointer group"
              >
                <div className="aspect-[16/10] bg-stone-200 overflow-hidden flex items-center justify-center">
                  {lap.gambar ? (
                    <img
                      src={getFieldImage(lap, idx)}
                      alt={lap.nama}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                          'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80';
                      }}
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-stone-400" />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4 w-full">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
                      {lap.jenis_nama || lap.nama_jenis || 'Olahraga'}
                    </span>
                    <h3 className="font-serif text-2xl text-[#181816] mt-1">{lap.nama}</h3>
                    <p className="text-xs text-stone-500 mt-1.5">
                      Operasional {lap.jam_buka?.slice(0, 5)} – {lap.jam_tutup?.slice(0, 5)} WIB
                    </p>
                  </div>
                  <div className="pt-3 border-t border-stone-200 flex items-center justify-between w-full">
                    <span className="text-sm font-medium text-[#181816]">
                      {formatRupiah(lap.harga_mulai_per_jam ?? lap.min_harga ?? 0)}{' '}
                      <span className="text-xs font-normal text-stone-500">/ jam</span>
                    </span>
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#181816] border-b border-[#181816]/40 pb-0.5">
                      Pilih Slot
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // VIEW 2: SLOT PICKER + SUMMARY + CATATAN PENYEWA
  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-stone-300/80 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveLapangan(null)}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Pilihan Lapangan</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Hourly Slot Picker */}
        <div className="lg:col-span-8 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-stone-200">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">
                Form Booking · {activeLapangan.jenis_nama || activeLapangan.nama_jenis || 'Arena'}
              </p>
              <h2 className="font-serif text-3xl text-[#181816] mt-0.5">{activeLapangan.nama}</h2>
              <p className="text-xs text-stone-500 mt-1">
                {formatDateIndo(selectedDate)} · Operasional{' '}
                {activeLapangan.jam_buka?.slice(0, 5)} – {activeLapangan.jam_tutup?.slice(0, 5)} WIB
              </p>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.16em] text-stone-500 mb-1">
                Tanggal Main
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3.5 py-2 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
              />
            </div>
          </div>
          

          {loadingJadwal ? (
            <div className="py-16 flex justify-center">
              <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !jadwalData?.slots || jadwalData.slots.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500">
              Tidak ada slot jam operasional yang tersedia untuk tanggal ini.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {jadwalData.slots.map((slot) => {
                const sStart = parseInt(slot.jam_mulai.split(':')[0], 10);
                const sEnd = parseInt(slot.jam_selesai.split(':')[0], 10);
                const curStart = selectedStart ? parseInt(selectedStart.split(':')[0], 10) : null;
                const curEnd = selectedEnd ? parseInt(selectedEnd.split(':')[0], 10) : null;

                const isPast = isSlotPast(slot);
                const isSelected =
                  curStart !== null && curEnd !== null && sStart >= curStart && sEnd <= curEnd;
                const isAvailable = slot.status === 'tersedia' && !isPast;

                let btnStyle = 'bg-stone-200/90 text-stone-500 border-stone-300 cursor-not-allowed opacity-80';
                if (isAvailable) {
                  btnStyle = 'bg-white text-[#181816] border-stone-300 hover:border-[#181816] cursor-pointer';
                }
                if (isSelected) {
                  btnStyle = 'bg-[#181816] text-white border-[#181816]';
                }

                return (
                  <button
                    key={slot.jam_mulai}
                    type="button"
                    onClick={() => handleSlotClick(slot)}
                    disabled={!isAvailable}
                    className={`p-3.5 border text-center transition-colors flex flex-col items-center justify-center ${btnStyle}`}
                  >
                    <span className="font-mono text-xs sm:text-sm">
                      {slot.jam_mulai.slice(0, 5)} – {slot.jam_selesai.slice(0, 5)}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.12em] mt-1 opacity-85">
                      {isSelected
                        ? (preview?.durasi > 1 ? `Dipilih (${sStart - curStart + 1}/${preview.durasi})` : 'Dipilih')
                        : isAvailable
                        ? 'Tersedia'
                        : isPast
                        ? 'Lewat'
                        : 'Terisi'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Summary & Walk-in Note */}
        <div className="lg:col-span-4 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6">
          <h3 className="font-serif text-2xl text-[#181816] pb-4 border-b border-stone-200">
            Ringkasan Pemesanan
          </h3>

          <div className="p-4 bg-[#F6F5F1] border border-stone-300/80 space-y-2">
            <label className="block text-[11px] uppercase tracking-[0.14em] text-stone-600">
              Catatan
            </label>
            <input
              type="text"
              value={catatanPenyewa}
              onChange={(e) => setCatatanPenyewa(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-stone-300 text-xs text-[#181816] focus:outline-none focus:border-[#181816]"
              required
            />
            <p className="text-[10px] text-stone-500">
              Dicatat atas nama petugas yang memesan, dengan detail.
            </p>
          </div>

          <div className="space-y-3 text-xs text-stone-600">
            <div className="flex justify-between gap-2">
              <span>Lapangan</span>
              <span className="font-medium text-[#181816] text-right">{activeLapangan.nama}</span>
            </div>
            <div className="flex justify-between">
              <span>Tanggal</span>
              <span className="font-medium text-[#181816]">{formatDateIndo(selectedDate)}</span>
            </div>
            <div className="flex justify-between">
              <span>Jam Main</span>
              <span className="font-mono font-medium text-[#181816]">
                {selectedStart && selectedEnd
                  ? `${selectedStart.slice(0, 5)} – ${selectedEnd.slice(0, 5)} WIB`
                  : 'Belum dipilih'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span>Durasi</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Kurangi 1 jam"
                  onClick={() => handleDurationSelect(Math.max(1, (preview?.durasi || selectedDuration) - 1))}
                  disabled={(preview?.durasi || selectedDuration) <= 1}
                  className="w-6 h-6 flex items-center justify-center border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-mono font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-medium text-[#181816] font-mono min-w-[3.5rem] text-center">
                  {preview?.durasi || selectedDuration} Jam
                </span>
                <button
                  type="button"
                  title="Tambah 1 jam"
                  onClick={() => handleDurationSelect((preview?.durasi || selectedDuration) + 1)}
                  disabled={(preview?.durasi || selectedDuration) >= 8}
                  className="w-6 h-6 flex items-center justify-center border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-mono font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {preview && (
            <div className="p-4 bg-[#F6F5F1] border border-stone-200 space-y-2 text-xs">
              <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500 block">
                Rincian Tarif ({preview.tipeHari})
              </span>
              {preview.jamSiang > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Sesi Siang ({preview.jamSiang} jam)</span>
                  <span>{formatRupiah(preview.jamSiang * preview.tSiang)}</span>
                </div>
              )}
              {preview.jamMalam > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Sesi Malam ({preview.jamMalam} jam)</span>
                  <span>{formatRupiah(preview.jamMalam * preview.tMalam)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-3 border-t border-stone-300/70">
                <span className="uppercase tracking-[0.14em] text-[10px] text-stone-500">Total</span>
                <span className="font-serif text-2xl text-[#181816]">
                  {formatRupiah(preview.total)}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleBookingSubmit}
            disabled={!selectedStart || !selectedEnd || isSubmitting}
            className="w-full py-3.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer disabled:opacity-40"
          >
            {isSubmitting ? 'Memproses...' : 'Konfirmasi Pemesanan'}
          </button>
        </div>
      </div>
    </div>
  );
}
