import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { Search, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CariBookingPage() {
  const navigate = useNavigate();

  // View state: 'list' | 'detail' | 'booking'
  const [view, setView] = useState('list');

  const [lapanganList, setLapanganList] = useState([]);
  const [jenisList, setJenisList] = useState([]);
  const [loadingFields, setLoadingFields] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedJenis, setSelectedJenis] = useState('');

  // Selected field & detail
  const [activeLapangan, setActiveLapangan] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailSlide, setDetailSlide] = useState(0);

  const getLocalToday = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Booking state (locked to activeLapangan)
  const [selectedDate, setSelectedDate] = useState(getLocalToday);
  const [jadwalData, setJadwalData] = useState(null);
  const [loadingJadwal, setLoadingJadwal] = useState(false);
  const [selectedStart, setSelectedStart] = useState('');
  const [selectedEnd, setSelectedEnd] = useState('');
  const [selectedDuration, setSelectedDuration] = useState(1);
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

  const handleSelectField = async (lap) => {
    setActiveLapangan(lap);
    setDetailSlide(0);
    setView('detail');
    setLoadingDetail(true);
    try {
      const res = await api.get(`/lapangan/${lap.id}`);
      if (res.data?.success) {
        setDetailData(res.data.data);
      } else {
        setDetailData(lap);
      }
    } catch {
      setDetailData(lap);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (view !== 'booking' || !activeLapangan?.id || !selectedDate) return;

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
  }, [view, activeLapangan, selectedDate]);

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

    try {
      setIsSubmitting(true);
      const res = await api.post('/booking', {
        lapangan_id: Number(activeLapangan.id),
        tanggal: selectedDate,
        jam_mulai: selectedStart.slice(0, 5),
        jam_selesai: selectedEnd.slice(0, 5),
      });

      if (res.data?.success) {
        toast.success('Pemesanan dibuat! Silakan pilih metode pembayaran.');
        navigate(`/booking/pembayaran/${res.data.data.id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses booking');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFieldImage = (lap, idx = 0) => {
    const fallbackImages = ['/futsal-arena.jpg', '/minisoccer-arena.jpg', '/badminton-court.jpg'];
    if (!lap?.gambar) return fallbackImages[idx % fallbackImages.length];
    return lap.gambar.startsWith('/uploads')
      ? `http://localhost:5000${lap.gambar}`
      : `http://localhost:5000/uploads/lapangan/${lap.gambar}`;
  };

  // VIEW 1: ONLY LIST OF FIELDS
  if (view === 'list') {
    return (
      <div className="space-y-8">
        <div className="pb-6 border-b border-stone-300/80">
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Katalog Arena</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Cari &amp; Booking Lapangan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Pilih salah satu lapangan di bawah ini untuk melihat detail dan melakukan pemesanan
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
            Tidak ada lapangan yang sesuai dengan pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLapangan.map((lap, idx) => (
              <button
                key={lap.id}
                type="button"
                onClick={() => handleSelectField(lap)}
                className="group bg-white border border-stone-300/80 hover:border-[#181816] text-left transition-colors flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-stone-200">
                  <img
                    src={getFieldImage(lap, idx)}
                    alt={lap.nama}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80';
                    }}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
                      {lap.nama_jenis || 'Olahraga'}
                    </span>
                    <h3 className="font-serif text-2xl text-[#181816] mt-1 group-hover:italic">
                      {lap.nama}
                    </h3>
                    <p className="text-xs text-stone-500 mt-1.5">
                      Operasional {lap.jam_buka?.slice(0, 5)} – {lap.jam_tutup?.slice(0, 5)} WIB
                    </p>
                  </div>
                  <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
                    <span className="text-sm font-medium text-[#181816]">
                      {formatRupiah(lap.harga_mulai_per_jam ?? lap.min_harga ?? 0)}{' '}
                      <span className="text-xs font-normal text-stone-500">/ jam</span>
                    </span>
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#181816] border-b border-[#181816]/40 pb-0.5">
                      Lihat Detail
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

  // VIEW 2: DETAIL LAPANGAN
  if (view === 'detail' && activeLapangan) {
    const detail = detailData || activeLapangan;
    const tariffs = detail.tarif || [];
    const weekdaySiang = tariffs.find((t) => t.tipe_hari === 'weekday' && t.pakai_lampu === 0);
    const weekdayMalam = tariffs.find((t) => t.tipe_hari === 'weekday' && t.pakai_lampu === 1);
    const weekendSiang = tariffs.find((t) => t.tipe_hari === 'weekend' && t.pakai_lampu === 0);
    const weekendMalam = tariffs.find((t) => t.tipe_hari === 'weekend' && t.pakai_lampu === 1);

    return (
      <div className="space-y-8">
        <div className="pb-5 border-b border-stone-300/80 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView('list')}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Lapangan</span>
          </button>
        </div>

        {loadingDetail ? (
          <div className="py-20 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-white border border-stone-300/80 p-6 sm:p-8">
              <div className="lg:col-span-6 space-y-2.5">
                {(() => {
                  const imgs =
                    Array.isArray(detail.gambar_list) && detail.gambar_list.length > 0
                      ? detail.gambar_list.map((g) => getFieldImage({ gambar: g }))
                      : [getFieldImage(detail)];
                  const cur = imgs[detailSlide] || imgs[0];
                  return (
                    <>
                      <div className="relative aspect-[4/3] bg-stone-200 overflow-hidden">
                        <img
                          src={cur}
                          alt={detail.nama}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src =
                              'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80';
                          }}
                        />
                        {imgs.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setDetailSlide((p) => (p === 0 ? imgs.length - 1 : p - 1))
                              }
                              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDetailSlide((p) => (p === imgs.length - 1 ? 0 : p + 1))
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                            <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 bg-black/70 text-white text-[10px] font-mono">
                              {detailSlide + 1} / {imgs.length}
                            </span>
                          </>
                        )}
                      </div>
                      {imgs.length > 1 && (
                        <div className="grid grid-cols-5 gap-2">
                          {imgs.map((s, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setDetailSlide(idx)}
                              className={`aspect-[4/3] overflow-hidden border cursor-pointer ${
                                detailSlide === idx
                                  ? 'border-[#181816] ring-1 ring-[#181816]'
                                  : 'border-stone-300 opacity-60 hover:opacity-100'
                              }`}
                            >
                              <img src={s} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">
                    {detail.jenis_nama || detail.nama_jenis || 'Arena Olahraga'}
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl text-[#181816] mt-1">
                    {detail.nama}
                  </h2>
                  {Array.isArray(detail.fasilitas) && detail.fasilitas.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {detail.fasilitas.map((f) => (
                        <span
                          key={f}
                          className="px-2 py-0.5 text-[11px] bg-[#F6F5F1] border border-stone-300 text-stone-700"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-t border-b border-stone-200">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500 block">
                      Jam Operasional
                    </span>
                    <p className="font-serif text-xl text-[#181816] mt-1">
                      {detail.jam_buka?.slice(0, 5)} – {detail.jam_tutup?.slice(0, 5)} WIB
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500 block">
                      Mulai Tarif Lampu
                    </span>
                    <p className="font-serif text-xl text-[#181816] mt-1">
                      {detail.jam_mulai_lampu?.slice(0, 5) || '17:00'} WIB
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-stone-500">
                    Matriks Tarif Per Jam
                  </p>
                  <div className="flex justify-between text-stone-600">
                    <span>Hari Kerja · Siang / Malam</span>
                    <span className="font-medium text-[#181816]">
                      {weekdaySiang ? formatRupiah(weekdaySiang.harga_per_jam) : '-'} /{' '}
                      {weekdayMalam ? formatRupiah(weekdayMalam.harga_per_jam) : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Akhir Pekan · Siang / Malam</span>
                    <span className="font-medium text-[#181816]">
                      {weekendSiang ? formatRupiah(weekendSiang.harga_per_jam) : '-'} /{' '}
                      {weekendMalam ? formatRupiah(weekendMalam.harga_per_jam) : '-'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setView('booking')}
                  className="w-full py-3.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer"
                >
                  Booking Sekarang
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // VIEW 3: LOCKED BOOKING FORM FOR THE SELECTED FIELD ONLY
  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-stone-300/80 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setView('detail')}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Detail</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Hourly Slot Picker (Field Locked) */}
        <div className="lg:col-span-8 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-stone-200">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">
                Form Booking · {activeLapangan?.nama_jenis || 'Arena'}
              </p>
              <h2 className="font-serif text-3xl text-[#181816] mt-0.5">
                {activeLapangan?.nama}
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                {formatDateIndo(selectedDate)} · Operasional{' '}
                {activeLapangan?.jam_buka?.slice(0, 5)} – {activeLapangan?.jam_tutup?.slice(0, 5)} WIB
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
                    <span className="text-[10px] uppercase tracking-[0.12em] mt-1 opacity-75">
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

        {/* Right: Locked Summary Checkout */}
        <div className="lg:col-span-4 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6">
          <h3 className="font-serif text-2xl text-[#181816] pb-4 border-b border-stone-200">
            Ringkasan Pemesanan
          </h3>

          <div className="space-y-3 text-xs text-stone-600">
            <div className="flex justify-between">
              <span>Lapangan</span>
              <span className="font-medium text-[#181816]">{activeLapangan?.nama}</span>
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
                  <span className="font-medium text-[#181816]">
                    {formatRupiah(preview.jamSiang * preview.tSiang)}
                  </span>
                </div>
              )}
              {preview.jamMalam > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Sesi Malam ({preview.jamMalam} jam)</span>
                  <span className="font-medium text-[#181816]">
                    {formatRupiah(preview.jamMalam * preview.tMalam)}
                  </span>
                </div>
              )}
              <div className="pt-3 border-t border-stone-300/80 flex justify-between items-baseline">
                <span className="text-xs uppercase tracking-[0.14em] text-stone-600">Total</span>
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
            className="w-full py-3.5 px-4 bg-[#181816] hover:bg-stone-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Memproses...' : 'Konfirmasi Pemesanan'}
          </button>
        </div>
      </div>
    </div>
  );
}
