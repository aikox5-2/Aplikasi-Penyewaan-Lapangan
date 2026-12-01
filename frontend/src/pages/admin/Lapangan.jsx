import React, { useState, useEffect } from 'react';
import { lapanganService, jenisLapanganService } from '../../services/api';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import { Plus, X, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const PRESET_FASILITAS = [
  'Kamar Mandi',
  'Ruang Ganti',
  'Parkir Luas',
  'Musholla',
  'Kantin',
  'Wi-Fi',
  'Tribun Penonton',
  'Sewa Perlengkapan',
];

const getImgUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads')) return `http://localhost:5000${path}`;
  return `http://localhost:5000/uploads/lapangan/${path}`;
};

export default function AdminLapangan() {
  const [lapanganList, setLapanganList] = useState([]);
  const [jenisList, setJenisList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    nama: '',
    jenis_id: '',
    jam_buka: '07:00',
    jam_tutup: '23:00',
    jam_mulai_lampu: '17:00',
    status: 'aktif',
  });
  const [fasilitas, setFasilitas] = useState([]);
  const [customFasilitas, setCustomFasilitas] = useState('');
  const [existingImages, setExistingImages] = useState([]);
  const [newImageFiles, setNewImageFiles] = useState([]);
  const [coverNewFirst, setCoverNewFirst] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lapRes, jenRes] = await Promise.all([
        lapanganService.getAllLapangan(),
        jenisLapanganService.getAll(),
      ]);
      setLapanganList(Array.isArray(lapRes.data?.data) ? lapRes.data.data : []);
      setJenisList(Array.isArray(jenRes.data?.data) ? jenRes.data.data : []);
    } catch (err) {
      console.error('Error fetching lapangan data:', err);
      toast.error('Gagal memuat data lapangan');
      setLapanganList([]);
      setJenisList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        nama: item.nama,
        jenis_id: item.jenis_id,
        jam_buka: item.jam_buka ? item.jam_buka.slice(0, 5) : '07:00',
        jam_tutup: item.jam_tutup ? item.jam_tutup.slice(0, 5) : '23:00',
        jam_mulai_lampu: item.jam_mulai_lampu ? item.jam_mulai_lampu.slice(0, 5) : '17:00',
        status: item.status || 'aktif',
      });
      setFasilitas(Array.isArray(item.fasilitas) ? item.fasilitas : []);
      const imgs = Array.isArray(item.gambar_list) && item.gambar_list.length > 0
        ? item.gambar_list
        : item.gambar
          ? [item.gambar]
          : [];
      setExistingImages(imgs);
    } else {
      setEditingItem(null);
      setFormData({
        nama: '',
        jenis_id: jenisList[0]?.id || '',
        jam_buka: '07:00',
        jam_tutup: '23:00',
        jam_mulai_lampu: '17:00',
        status: 'aktif',
      });
      setFasilitas([]);
      setExistingImages([]);
    }
    setCustomFasilitas('');
    setNewImageFiles([]);
    setCoverNewFirst(false);
    setModalOpen(true);
  };

  const toggleFasilitas = (label) => {
    setFasilitas((prev) =>
      prev.includes(label) ? prev.filter((f) => f !== label) : [...prev, label]
    );
  };

  const handleAddCustomFasilitas = () => {
    const val = customFasilitas.trim();
    if (!val) return;
    if (!fasilitas.includes(val)) {
      setFasilitas((prev) => [...prev, val]);
    }
    setCustomFasilitas('');
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setNewImageFiles((prev) => [...prev, ...files]);
    }
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formPayload = new FormData();
      formPayload.append('nama', formData.nama);
      formPayload.append('jenis_id', formData.jenis_id);
      formPayload.append('jam_buka', formData.jam_buka);
      formPayload.append('jam_tutup', formData.jam_tutup);
      formPayload.append('jam_mulai_lampu', formData.jam_mulai_lampu);
      formPayload.append('status', formData.status);
      formPayload.append('fasilitas', JSON.stringify(fasilitas));
      formPayload.append('existing_gambar', JSON.stringify(existingImages));
      if (coverNewFirst) {
        formPayload.append('cover_new_first', '1');
      }

      newImageFiles.forEach((file) => {
        formPayload.append('gambar', file);
      });

      if (editingItem) {
        await lapanganService.updateLapangan(editingItem.id, formPayload);
        toast.success('Data lapangan berhasil diperbarui');
      } else {
        await lapanganService.createLapangan(formPayload);
        toast.success('Lapangan baru berhasil ditambahkan');
      }

      setModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menyimpan lapangan';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, nama) => {
    setConfirmDelete({ id, nama });
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await lapanganService.deleteLapangan(confirmDelete.id);
      toast.success('Lapangan berhasil dihapus');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menghapus lapangan';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Master Data</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Manajemen Lapangan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Tambah, perbarui jam operasional, fasilitas, dan galeri foto lapangan olahraga
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Lapangan</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : lapanganList.length === 0 ? (
          <EmptyState
            title="Belum Ada Lapangan"
            description="Daftar lapangan masih kosong. Silakan tambahkan lapangan baru untuk mulai disewakan."
            actionText="Tambah Lapangan"
            onAction={() => handleOpenModal()}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500 bg-[#F6F5F1]/60">
                  <th className="py-3.5 px-5 font-medium">Lapangan</th>
                  <th className="py-3.5 px-5 font-medium">Jenis</th>
                  <th className="py-3.5 px-5 font-medium">Jam Operasional</th>
                  <th className="py-3.5 px-5 font-medium">Lampu Mulai</th>
                  <th className="py-3.5 px-5 font-medium">Status</th>
                  <th className="py-3.5 px-5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {lapanganList.map((lap) => {
                  const thumb = (Array.isArray(lap.gambar_list) && lap.gambar_list[0]) || lap.gambar;
                  const fasList = Array.isArray(lap.fasilitas) ? lap.fasilitas : [];
                  return (
                    <tr key={lap.id} className="hover:bg-[#F6F5F1]/50 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-10 bg-stone-100 overflow-hidden flex-shrink-0 border border-stone-200 flex items-center justify-center">
                            {thumb ? (
                              <img
                                src={getImgUrl(thumb)}
                                alt={lap.nama}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src =
                                    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=300&q=80';
                                }}
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-stone-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-[#181816]">{lap.nama}</p>
                            {fasList.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {fasList.slice(0, 3).map((f) => (
                                  <span
                                    key={f}
                                    className="px-1.5 py-0.5 text-[10px] bg-[#F6F5F1] border border-stone-200 text-stone-600"
                                  >
                                    {f}
                                  </span>
                                ))}
                                {fasList.length > 3 && (
                                  <span className="text-[10px] text-stone-400">
                                    +{fasList.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-stone-600">
                        {lap.jenis_nama || lap.nama_jenis || '-'}
                      </td>
                      <td className="py-4 px-5 text-stone-600 text-xs whitespace-nowrap">
                        {lap.jam_buka?.slice(0, 5)} – {lap.jam_tutup?.slice(0, 5)} WIB
                      </td>
                      <td className="py-4 px-5 text-stone-600 text-xs whitespace-nowrap">
                        {lap.jam_mulai_lampu?.slice(0, 5)} WIB
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-[11px] font-medium border ${
                            lap.status === 'aktif'
                              ? 'bg-stone-100 text-[#181816] border-stone-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {lap.status === 'aktif' ? 'Aktif' : 'Dalam Perbaikan'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => handleOpenModal(lap)}
                            className="text-xs text-stone-600 hover:text-[#181816] border-b border-stone-300 hover:border-[#181816] pb-0.5 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(lap.id, lap.nama)}
                            className="text-xs text-rose-600 hover:text-rose-800 border-b border-rose-200 hover:border-rose-600 pb-0.5 cursor-pointer"
                          >
                            Hapus
                          </button>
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

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white border border-stone-300 shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="font-serif text-2xl text-[#181816]">
                {editingItem ? 'Edit Data Lapangan' : 'Tambah Lapangan Baru'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-stone-400 hover:text-[#181816] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Nama Lapangan *
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Contoh: Lapangan Futsal Arena 1"
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Jenis Lapangan *
                </label>
                <select
                  value={formData.jenis_id}
                  onChange={(e) => setFormData({ ...formData, jenis_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] bg-white"
                  required
                >
                  <option value="">-- Pilih Jenis Olahraga --</option>
                  {jenisList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Jam Buka *
                  </label>
                  <input
                    type="time"
                    value={formData.jam_buka}
                    onChange={(e) => setFormData({ ...formData, jam_buka: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Jam Tutup *
                  </label>
                  <input
                    type="time"
                    value={formData.jam_tutup}
                    onChange={(e) => setFormData({ ...formData, jam_tutup: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Mulai Tarif Lampu *
                  </label>
                  <input
                    type="time"
                    value={formData.jam_mulai_lampu}
                    onChange={(e) => setFormData({ ...formData, jam_mulai_lampu: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Status Operasional *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] bg-white"
                    required
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Dalam Perbaikan</option>
                  </select>
                </div>
              </div>

              {/* Fasilitas Multi-Label */}
              <div className="space-y-2.5 pt-1">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600">
                  Label Fasilitas (Bisa Lebih Dari Satu)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_FASILITAS.map((item) => {
                    const active = fasilitas.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleFasilitas(item)}
                        className={`px-2.5 py-1 text-[11px] border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#181816] text-white border-[#181816]'
                            : 'bg-[#F6F5F1] text-stone-600 border-stone-300 hover:border-[#181816]'
                        }`}
                      >
                        {active ? `✓ ${item}` : `+ ${item}`}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customFasilitas}
                    onChange={(e) => setCustomFasilitas(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomFasilitas();
                      }
                    }}
                    placeholder="Tambah fasilitas lainnya (mis. AC, Tribun VIP)..."
                    className="flex-1 px-3 py-2 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomFasilitas}
                    className="px-4 py-2 text-xs border border-stone-300 bg-[#F6F5F1] hover:bg-stone-200 text-[#181816] cursor-pointer"
                  >
                    Tambah
                  </button>
                </div>

                {fasilitas.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {fasilitas.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] bg-stone-100 border border-stone-300 text-[#181816]"
                      >
                        {f}
                        <button
                          type="button"
                          onClick={() => toggleFasilitas(f)}
                          className="text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Multi-photo Upload */}
              <div className="space-y-2.5 pt-1">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600">
                  Foto / Galeri Lapangan (Bisa Lebih Dari 1)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileSelect}
                  className="w-full text-xs text-stone-500 file:mr-4 file:py-2 file:px-4 file:border file:border-stone-300 file:text-xs file:bg-[#F6F5F1] file:text-[#181816] hover:file:bg-stone-200"
                />

                {(existingImages.length > 0 || newImageFiles.length > 0) && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                    {existingImages.map((img, idx) => {
                      const isPrimary = !coverNewFirst && idx === 0;
                      return (
                        <div
                          key={`ex-${idx}`}
                          className={`relative aspect-[4/3] border bg-stone-100 overflow-hidden ${
                            isPrimary ? 'border-[#181816] ring-1 ring-[#181816]' : 'border-stone-200'
                          }`}
                        >
                          <img src={getImgUrl(img)} alt="existing" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setExistingImages((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 w-5 h-5 bg-black/70 text-white flex items-center justify-center text-xs cursor-pointer hover:bg-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {isPrimary ? (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#181816] text-white text-[9px] uppercase tracking-wider">
                              Utama
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setCoverNewFirst(false);
                                setExistingImages((prev) => {
                                  const picked = prev[idx];
                                  return [picked, ...prev.filter((_, i) => i !== idx)];
                                });
                              }}
                              className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/70 hover:bg-[#181816] text-white text-[9px] uppercase tracking-wider cursor-pointer"
                            >
                              Jadikan Utama
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {newImageFiles.map((file, idx) => {
                      const isPrimary = (coverNewFirst || existingImages.length === 0) && idx === 0;
                      return (
                        <div
                          key={`new-${idx}`}
                          className={`relative aspect-[4/3] border bg-stone-100 overflow-hidden ${
                            isPrimary ? 'border-[#181816] ring-1 ring-[#181816]' : 'border-emerald-400'
                          }`}
                        >
                          <img
                            src={URL.createObjectURL(file)}
                            alt={file.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setNewImageFiles((prev) => prev.filter((_, i) => i !== idx));
                              if (coverNewFirst && idx === 0) setCoverNewFirst(false);
                            }}
                            className="absolute top-1 right-1 w-5 h-5 bg-black/70 text-white flex items-center justify-center text-xs cursor-pointer hover:bg-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {isPrimary ? (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#181816] text-white text-[9px] uppercase tracking-wider">
                              Utama
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setCoverNewFirst(true);
                                setNewImageFiles((prev) => {
                                  const picked = prev[idx];
                                  return [picked, ...prev.filter((_, i) => i !== idx)];
                                });
                              }}
                              className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/70 hover:bg-[#181816] text-white text-[9px] uppercase tracking-wider cursor-pointer"
                            >
                              Jadikan Utama
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs text-stone-600 hover:text-[#181816] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-xs uppercase tracking-[0.16em] bg-[#181816] hover:bg-stone-800 text-white cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Lapangan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Hapus Lapangan"
        message={`Yakin ingin menghapus lapangan "${confirmDelete?.nama}"? Semua jadwal dan tarif terkait akan terdampak.`}
        confirmText="Ya, Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
