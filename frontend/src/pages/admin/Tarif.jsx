import React, { useState, useEffect } from 'react';
import { tarifService, lapanganService } from '../../services/api';
import { formatRupiah } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import { ArrowLeft, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const getImgUrl = (lap) => {
  const path = (Array.isArray(lap?.gambar_list) && lap.gambar_list[0]) || lap?.gambar;
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads')) return `http://localhost:5000${path}`;
  return `http://localhost:5000/uploads/lapangan/${path}`;
};

export default function AdminTarif() {
  const [lapanganList, setLapanganList] = useState([]);
  const [selectedLapangan, setSelectedLapangan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingTarif, setLoadingTarif] = useState(false);
  const [saving, setSaving] = useState(false);

  const [tarifForm, setTarifForm] = useState({
    weekday_siang: '',
    weekday_malam: '',
    weekend_siang: '',
    weekend_malam: '',
  });
  const [savedTarifs, setSavedTarifs] = useState([]);

  useEffect(() => {
    fetchLapangan();
  }, []);

  const fetchLapangan = async () => {
    setLoading(true);
    try {
      const res = await lapanganService.getAllLapangan();
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setLapanganList(list);
    } catch (err) {
      console.error('Error fetching lapangan for tarif:', err);
      toast.error('Gagal mengambil daftar lapangan');
      setLapanganList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectLapangan = async (lap) => {
    setSelectedLapangan(lap);
    await fetchTarifByLapangan(lap.id);
  };

  const fetchTarifByLapangan = async (id) => {
    setLoadingTarif(true);
    try {
      const res = await tarifService.getTarifByLapangan(id);
      const rawData = res.data?.data;
      const tarifs = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.tarif)
          ? rawData.tarif
          : [];

      setSavedTarifs(tarifs);

      const formState = {
        weekday_siang: '',
        weekday_malam: '',
        weekend_siang: '',
        weekend_malam: '',
      };

      tarifs.forEach((t) => {
        const val = t.harga_per_jam !== null && t.harga_per_jam !== undefined ? String(t.harga_per_jam) : '';
        if (t.tipe_hari === 'weekday' && !t.pakai_lampu) {
          formState.weekday_siang = val;
        } else if (t.tipe_hari === 'weekday' && t.pakai_lampu) {
          formState.weekday_malam = val;
        } else if (t.tipe_hari === 'weekend' && !t.pakai_lampu) {
          formState.weekend_siang = val;
        } else if (t.tipe_hari === 'weekend' && t.pakai_lampu) {
          formState.weekend_malam = val;
        }
      });

      setTarifForm(formState);
    } catch (err) {
      console.error('Error loading tariffs for lapangan:', err);
      toast.error('Gagal memuat konfigurasi tarif lapangan');
    } finally {
      setLoadingTarif(false);
    }
  };

  const handleInputChange = (field, value) => {
    setTarifForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    if (!selectedLapangan) return;

    setSaving(true);
    try {
      const promises = [
        tarifService.upsertTarif({
          lapangan_id: Number(selectedLapangan.id),
          tipe_hari: 'weekday',
          pakai_lampu: 0,
          harga_per_jam: Number(tarifForm.weekday_siang) || 0,
        }),
        tarifService.upsertTarif({
          lapangan_id: Number(selectedLapangan.id),
          tipe_hari: 'weekday',
          pakai_lampu: 1,
          harga_per_jam: Number(tarifForm.weekday_malam) || 0,
        }),
        tarifService.upsertTarif({
          lapangan_id: Number(selectedLapangan.id),
          tipe_hari: 'weekend',
          pakai_lampu: 0,
          harga_per_jam: Number(tarifForm.weekend_siang) || 0,
        }),
        tarifService.upsertTarif({
          lapangan_id: Number(selectedLapangan.id),
          tipe_hari: 'weekend',
          pakai_lampu: 1,
          harga_per_jam: Number(tarifForm.weekend_malam) || 0,
        }),
      ];

      await Promise.all(promises);
      toast.success('Konfigurasi tarif berhasil disimpan!');
      await fetchTarifByLapangan(selectedLapangan.id);
      fetchLapangan();
    } catch (err) {
      console.error('Error saving tariffs:', err);
      toast.error('Gagal menyimpan tarif lapangan');
    } finally {
      setSaving(false);
    }
  };

  // VIEW 1: CARD GRID PILIH LAPANGAN (SEPERTI HALAMAN BOOKING)
  if (!selectedLapangan) {
    return (
      <div className="space-y-8">
        <div className="pb-6 border-b border-stone-300/80">
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Konfigurasi Biaya</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Manajemen Tarif Lapangan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Pilih salah satu lapangan di bawah ini untuk melihat atau mengatur matriks tarif per jam
          </p>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : lapanganList.length === 0 ? (
          <EmptyState
            title="Belum Ada Lapangan"
            description="Tambahkan lapangan terlebih dahulu sebelum mengatur tarif."
            actionText="Buka Menu Lapangan"
            actionLink="/admin/lapangan"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lapanganList.map((lap) => {
              const imgUrl = getImgUrl(lap);
              const isConfigured = Number(lap.total_tarif_terpasang || 0) > 0;
              return (
                <button
                  key={lap.id}
                  type="button"
                  onClick={() => handleSelectLapangan(lap)}
                  className="bg-white border border-stone-300/80 hover:border-[#181816] text-left transition-colors flex flex-col cursor-pointer group"
                >
                  <div className="aspect-[16/10] bg-stone-200 overflow-hidden flex items-center justify-center">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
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
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
                          {lap.jenis_nama || lap.nama_jenis || 'Olahraga'}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl text-[#181816] mt-1">{lap.nama}</h3>
                    </div>

                    <div className="pt-3 border-t border-stone-200 flex items-center justify-between w-full">
                      <span className="text-xs text-stone-600">
                        {lap.harga_mulai_per_jam
                          ? `Mulai ${formatRupiah(lap.harga_mulai_per_jam)}/jam`
                          : 'Belum ada tarif'}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#181816] border-b border-[#181816]/40 pb-0.5">
                        Atur Tarif
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // VIEW 2: FORM KONFIGURASI TARIF UNTUK LAPANGAN TERPILIH
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-6 border-b border-stone-300/80 space-y-3">
        <button
          type="button"
          onClick={() => setSelectedLapangan(null)}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-stone-500 hover:text-[#181816] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Pilihan Lapangan</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
              {selectedLapangan.jenis_nama || selectedLapangan.nama_jenis || 'Olahraga'}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
              {selectedLapangan.nama}
            </h1>
          </div>

          <div className="text-xs text-stone-600 bg-white px-4 py-3 border border-stone-300/80 space-y-0.5">
            <p>
              <span className="text-stone-500">Operasional : </span>{' '}
              <span className="font-medium text-[#181816]">
                {selectedLapangan.jam_buka?.slice(0, 5)} – {selectedLapangan.jam_tutup?.slice(0, 5)} WIB
              </span>
            </p>
            <p>
              <span className="text-stone-500">Mulai Lampu : </span>{' '}
              <span className="font-medium text-[#181816]">
                {selectedLapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'} WIB
              </span>
            </p>
          </div>
        </div>
      </div>

      {loadingTarif ? (
        <div className="py-16 flex justify-center">
          <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleSaveAll} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* WEEKDAY SECTION */}
              <div className="bg-white border border-stone-300/80 p-6 sm:p-7 space-y-5">
                <div className="pb-3 border-b border-stone-200">
                  <h3 className="font-serif text-2xl text-[#181816]">Hari Biasa (Weekday)</h3>
                  <p className="text-xs text-stone-500">Senin sampai Jumat</p>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Siang Hari (Tanpa Lampu) / Jam
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs">
                      Rp
                    </span>
                    <input
                      type="number"
                      value={tarifForm.weekday_siang}
                      onChange={(e) => handleInputChange('weekday_siang', e.target.value)}
                      placeholder="100000"
                      className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Sebelum jam {selectedLapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'}
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Malam Hari (Pakai Lampu) / Jam
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs">
                      Rp
                    </span>
                    <input
                      type="number"
                      value={tarifForm.weekday_malam}
                      onChange={(e) => handleInputChange('weekday_malam', e.target.value)}
                      placeholder="150000"
                      className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Mulai jam {selectedLapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'} ke atas
                  </p>
                </div>
              </div>

              {/* WEEKEND SECTION */}
              <div className="bg-white border border-stone-300/80 p-6 sm:p-7 space-y-5">
                <div className="pb-3 border-b border-stone-200">
                  <h3 className="font-serif text-2xl text-[#181816]">Akhir Pekan (Weekend)</h3>
                  <p className="text-xs text-stone-500">Sabtu dan Minggu</p>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Siang Hari (Tanpa Lampu) / Jam
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs">
                      Rp
                    </span>
                    <input
                      type="number"
                      value={tarifForm.weekend_siang}
                      onChange={(e) => handleInputChange('weekend_siang', e.target.value)}
                      placeholder="120000"
                      className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Sebelum jam {selectedLapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'}
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Malam Hari (Pakai Lampu) / Jam
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs">
                      Rp
                    </span>
                    <input
                      type="number"
                      value={tarifForm.weekend_malam}
                      onChange={(e) => handleInputChange('weekend_malam', e.target.value)}
                      placeholder="175000"
                      className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Mulai jam {selectedLapangan.jam_mulai_lampu?.slice(0, 5) || '17:00'} ke atas
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-3 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Simpan Konfigurasi Tarif</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
