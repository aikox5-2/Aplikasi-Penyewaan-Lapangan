import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function JadwalLapanganPage() {
  const { lapanganId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isPetugas, isAdmin } = useAuth();

  const getLocalToday = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const [lapanganList, setLapanganList] = useState([]);
  const [selectedLapanganId, setSelectedLapanganId] = useState(lapanganId || '');
  const [selectedDate, setSelectedDate] = useState(getLocalToday);

  const isSlotPast = (slot) => {
    const todayStr = getLocalToday();
    if (selectedDate < todayStr) return true;
    if (selectedDate === todayStr) {
      const slotHour = parseInt(slot.jam_mulai.split(':')[0], 10);
      return slotHour <= new Date().getHours();
    }
    return false;
  };

  const [jadwalData, setJadwalData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selectedStart, setSelectedStart] = useState('');
  const [selectedEnd, setSelectedEnd] = useState('');
  const [selectedDuration, setSelectedDuration] = useState(1);

  const [catatanPenyewa, setCatatanPenyewa] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchFields = async () => {
      try {
        const res = await api.get('/lapangan');
        if (res.data?.success) {
          setLapanganList(res.data.data);
          if (!selectedLapanganId && res.data.data.length > 0) {
            setSelectedLapanganId(res.data.data[0].id);
          }
        }
      } catch (e) {}
    };
    fetchFields();
  }, [selectedLapanganId]);

  // Note: Petugas/Admin bookings are recorded under their own account with manual catatanPenyewa.

  useEffect(() => {
    if (!selectedLapanganId || !selectedDate) return;

    const fetchJadwal = async () => {
      try {
        setLoading(true);
        setSelectedStart('');
        setSelectedEnd('');
        const res = await api.get(`/booking/jadwal/${selectedLapanganId}?tanggal=${selectedDate}`);
        if (res.data?.success) {
          setJadwalData(res.data.data);
        }
      } catch (err) {
        toast.error('Gagal memuat jadwal slot lapangan');
      } finally {
        setLoading(false);
      }
    };
    fetchJadwal();
  }, [selectedLapanganId, selectedDate]);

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
    const d = new Date(selectedDate);
    const day = d.getDay();
    const isWeekend = day === 0 || day === 6;
    const tipeHari = isWeekend ? 'weekend' : 'weekday';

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
      if (h < lampHr) {
        jamSiang++;
      } else {
        jamMalam++;
      }
    }

    const total = jamSiang * tSiang + jamMalam * tMalam;

    return {
      durasi,
      tipeHari,
      jamSiang,
      jamMalam,
      tSiang,
      tMalam,
      total,
    };
  };

  const preview = calculatePreview();

  if (isAdmin) {
    return (
      <div className="min-h-[70vh] bg-[#F6F5F1] text-[#181816] flex flex-col items-center justify-center p-6 text-center font-sans">
        <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Akses Dibatasi</p>
        <h2 className="font-serif text-3xl text-[#181816] mt-2">
          Admin Tidak Dapat Melihat Jadwal &amp; Membuat Booking
        </h2>
        <p className="text-xs text-stone-500 mt-2 max-w-md">
          Fitur melihat slot kosong, membuat booking, dan mencetak bukti reservasi hanya tersedia untuk Penyewa dan Petugas Arena.
        </p>
        <Link
          to="/admin/dashboard"
          className="mt-6 px-6 py-2.5 bg-[#181816] text-white text-xs uppercase tracking-[0.16em]"
        >
          Kembali ke Dashboard Admin
        </Link>
      </div>
    );
  }

  const handleBookingSubmit = async () => {
    if (!isAuthenticated) {
      toast.error('Silakan masuk terlebih dahulu untuk memesan.');
      navigate('/login');
      return;
    }

    if (!selectedStart || !selectedEnd) {
      toast.error('Pilih slot jam terlebih dahulu.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        lapangan_id: Number(selectedLapanganId),
        tanggal: selectedDate,
        jam_mulai: selectedStart.slice(0, 5),
        jam_selesai: selectedEnd.slice(0, 5),
      };

      if ((isPetugas || isAdmin) && catatanPenyewa.trim()) {
        payload.catatan = catatanPenyewa.trim();
      }

      const res = await api.post('/booking', payload);
      if (res.data?.success) {
        toast.success('Pemesanan dibuat! Silakan pilih metode pembayaran.');
        navigate(`/booking/pembayaran/${res.data.data.id}`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal memproses booking';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] py-12 sm:py-16 px-6 sm:px-10 font-sans">
      <div className="max-w-[1280px] mx-auto space-y-10">
        {/* Header */}
        <div className="pb-6 border-b border-stone-300/80 space-y-2">
          <Link
            to="/lapangan"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Katalog</span>
          </Link>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal text-[#181816]">
            Jadwal Ketersediaan Slot
          </h1>
        </div>

        {/* Date & Field Selection Bar */}
        <div className="bg-white border border-stone-300/80 p-5 flex flex-col md:flex-row gap-5 items-stretch md:items-end justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            {lapanganId ? (
              <div className="w-full sm:w-72">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                  Lapangan
                </label>
                <div className="w-full px-3.5 py-2.5 bg-[#F6F5F1] border border-stone-300/80 text-xs font-medium text-[#181816]">
                  {jadwalData?.lapangan?.nama ||
                    lapanganList.find((l) => String(l.id) === String(selectedLapanganId))?.nama ||
                    'Lapangan Dipilih'}
                </div>
              </div>
            ) : (
              <div className="w-full sm:w-72">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                  Lapangan
                </label>
                <select
                  value={selectedLapanganId}
                  onChange={(e) => setSelectedLapanganId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F6F5F1] border border-stone-300/80 text-xs text-[#181816] focus:outline-none focus:border-[#181816]"
                >
                  {lapanganList.map((lap) => (
                    <option key={lap.id} value={lap.id}>
                      {lap.nama} ({lap.nama_jenis || 'Olahraga'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="w-full sm:w-52">
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                Tanggal Main
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F6F5F1] border border-stone-300/80 text-xs text-[#181816] focus:outline-none focus:border-[#181816]"
              />
            </div>
          </div>

          {/* Minimalist Legend */}
          <div className="flex items-center gap-5 text-[11px] uppercase tracking-[0.12em] text-stone-600">
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-white border border-stone-400 inline-block" /> Tersedia
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-stone-200 inline-block" /> Terisi
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#181816] inline-block" /> Dipilih
            </span>
          </div>
        </div>

        {/* Main Grid & Checkout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Slot Grid */}
          <div className="lg:col-span-8 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-stone-200">
              <div>
                <h2 className="font-serif text-2xl text-[#181816]">
                  {jadwalData?.lapangan?.nama || 'Memuat Lapangan...'}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  {formatDateIndo(selectedDate)} · Operasional {jadwalData?.lapangan?.jam_buka?.slice(0, 5)} –{' '}
                  {jadwalData?.lapangan?.jam_tutup?.slice(0, 5)} WIB
                </p>
              </div>
              {jadwalData?.lapangan?.jam_mulai_lampu && (
                <span className="text-[11px] uppercase tracking-[0.14em] text-stone-600 border border-stone-300 px-3 py-1 bg-[#F6F5F1] self-start sm:self-auto">
                  Tarif Lampu &ge; {jadwalData.lapangan.jam_mulai_lampu.slice(0, 5)} WIB
                </span>
              )}
            </div>


          {loading ? (
              <div className="py-20 flex justify-center">
                <LoadingSpinner text="Memeriksa ketersediaan jam..." />
              </div>
            ) : !jadwalData?.slots || jadwalData.slots.length === 0 ? (
              <div className="text-center py-16 text-stone-500 text-xs">
                Tidak ada slot jam operasional yang aktif untuk hari ini.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {jadwalData.slots.map((slot) => {
                  const sStart = parseInt(slot.jam_mulai.split(':')[0], 10);
                  const sEnd = parseInt(slot.jam_selesai.split(':')[0], 10);

                  const curStart = selectedStart ? parseInt(selectedStart.split(':')[0], 10) : null;
                  const curEnd = selectedEnd ? parseInt(selectedEnd.split(':')[0], 10) : null;

                  const isPast = isSlotPast(slot);
                  const isSelected = curStart !== null && curEnd !== null && sStart >= curStart && sEnd <= curEnd;
                  const isAvailable = slot.status === 'tersedia' && !isPast;

                  let btnStyle = 'bg-stone-200/90 text-stone-500 border-stone-300 cursor-not-allowed opacity-80';
                  if (isAvailable) {
                    btnStyle =
                      'bg-white text-[#181816] border-stone-300 hover:border-[#181816] cursor-pointer';
                  }
                  if (isSelected) {
                    btnStyle = 'bg-[#181816] text-white border-[#181816]';
                  }

                  return (
                    <button
                      key={slot.jam_mulai}
                      onClick={() => handleSlotClick(slot)}
                      disabled={!isAvailable}
                      className={`p-3.5 border text-center transition-colors flex flex-col items-center justify-center ${btnStyle}`}
                    >
                      <span className="font-mono text-sm">
                        {slot.jam_mulai.slice(0, 5)} – {slot.jam_selesai.slice(0, 5)}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.14em] mt-1 opacity-85">
                        {isSelected ? (preview?.durasi > 1 ? `Dipilih (${sStart - curStart + 1}/${preview.durasi})` : 'Dipilih') : isAvailable ? 'Tersedia' : isPast ? 'Lewat' : 'Terisi'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Summary Checkout */}
          <div className="lg:col-span-4 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-2xl text-[#181816] pb-4 border-b border-stone-200">
              Ringkasan Pemesanan
            </h3>

            {(isPetugas || isAdmin) && (
              <div className="p-4 bg-[#F6F5F1] border border-stone-300/80 space-y-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-stone-600">
                  Catatan
                </label>
                <input
                  type="text"
                  value={catatanPenyewa}
                  onChange={(e) => setCatatanPenyewa(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 text-xs text-[#181816] focus:outline-none focus:border-[#181816]"
                />
                <p className="text-[10px] text-stone-500">
                  Catatan akan ditampilkan di detail pesanan.
                </p>
              </div>
            )}

            <div className="space-y-3 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Lapangan</span>
                <span className="font-medium text-[#181816]">{jadwalData?.lapangan?.nama || '-'}</span>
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
              <div className="flex justify-between">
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
              onClick={handleBookingSubmit}
              disabled={!selectedStart || !selectedEnd || isSubmitting}
              className="w-full py-3.5 px-4 bg-[#181816] hover:bg-stone-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer flex items-center justify-center"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Konfirmasi Pemesanan'
              )}
            </button>

            <p className="text-[11px] text-stone-500 text-center leading-relaxed">
              Slot waktu dikunci otomatis saat transaksi diproses untuk mencegah bentrok jadwal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
