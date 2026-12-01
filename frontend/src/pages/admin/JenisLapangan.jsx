import React, { useState, useEffect } from 'react';
import { jenisLapanganService } from '../../services/api';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import { Tag, Plus, Edit2, Trash2, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminJenisLapangan() {
  const [jenisList, setJenisList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [nama, setNama] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await jenisLapanganService.getAll();
      setJenisList(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      console.error('Error fetching jenis lapangan:', err);
      toast.error('Gagal mengambil jenis lapangan');
      setJenisList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setNama(item.nama);
    } else {
      setEditingItem(null);
      setNama('');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nama.trim()) return;

    setSubmitting(true);
    try {
      if (editingItem) {
        await jenisLapanganService.update(editingItem.id, { nama });
        toast.success('Jenis lapangan berhasil diperbarui');
      } else {
        await jenisLapanganService.create({ nama });
        toast.success('Jenis lapangan berhasil ditambahkan');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menyimpan jenis lapangan';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, name) => {
    setConfirmDelete({ id, name });
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await jenisLapanganService.delete(confirmDelete.id);
      toast.success('Jenis lapangan berhasil dihapus');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menghapus jenis lapangan';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Master Data</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Kategori &amp; Jenis Lapangan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Kelola macam cabang olahraga untuk pengelompokan fasilitas lapangan
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Jenis</span>
        </button>
      </div>

      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : jenisList.length === 0 ? (
          <EmptyState
            title="Belum Ada Jenis Lapangan"
            description="Kategori jenis olahraga masih kosong."
            actionText="Tambah Jenis Sekarang"
            onAction={() => handleOpenModal()}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500 bg-[#F6F5F1]/60">
                  <th className="py-3.5 px-5 w-20 font-medium">ID</th>
                  <th className="py-3.5 px-5 font-medium">Nama Jenis Lapangan</th>
                  <th className="py-3.5 px-5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {jenisList.map((j) => (
                  <tr key={j.id} className="hover:bg-[#F6F5F1]/50 transition-colors">
                    <td className="py-4 px-5 font-mono text-xs text-stone-400">#{j.id}</td>
                    <td className="py-4 px-5 font-medium text-[#181816]">{j.nama}</td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleOpenModal(j)}
                          className="text-xs text-stone-600 hover:text-[#181816] border-b border-stone-300 hover:border-[#181816] pb-0.5 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(j.id, j.nama)}
                          className="text-xs text-rose-600 hover:text-rose-800 border-b border-rose-200 hover:border-rose-600 pb-0.5 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white border border-stone-300 shadow-2xl max-w-sm w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="font-serif text-2xl text-[#181816]">
                {editingItem ? 'Edit Jenis Lapangan' : 'Tambah Jenis Lapangan'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-stone-400 hover:text-[#181816] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Nama Jenis Olahraga *
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Padel, Badminton, Tennis"
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  required
                />
              </div>
              <div className="pt-2 flex justify-end gap-3">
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
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Hapus Jenis Lapangan"
        message={`Yakin ingin menghapus jenis lapangan "${confirmDelete?.name}"?`}
        confirmText="Ya, Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
