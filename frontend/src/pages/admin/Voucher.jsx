import React, { useState, useEffect } from 'react';
import { voucherService } from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import { Plus, X, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminVoucher() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    tipe_diskon: 'nominal',
    nilai_diskon: '',
    min_transaksi: '0',
    maks_diskon: '',
    kuota: '',
    berlaku_sampai: '',
    status: 'aktif',
  });

  useEffect(() => {
    fetchVouchers();
  }, []);

  const fetchVouchers = async () => {
    setLoading(true);
    try {
      const res = await voucherService.getAll();
      setVouchers(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error('Gagal memuat daftar voucher');
      setVouchers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        kode: item.kode || '',
        nama: item.nama || '',
        tipe_diskon: item.tipe_diskon || 'nominal',
        nilai_diskon: String(item.nilai_diskon ?? ''),
        min_transaksi: String(item.min_transaksi ?? '0'),
        maks_diskon: item.maks_diskon ? String(item.maks_diskon) : '',
        kuota: item.kuota ? String(item.kuota) : '',
        berlaku_sampai: item.berlaku_sampai ? String(item.berlaku_sampai).slice(0, 10) : '',
        status: item.status || 'aktif',
      });
    } else {
      setEditingItem(null);
      setFormData({
        kode: '',
        nama: '',
        tipe_diskon: 'nominal',
        nilai_diskon: '',
        min_transaksi: '0',
        maks_diskon: '',
        kuota: '',
        berlaku_sampai: '',
        status: 'aktif',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        kode: formData.kode.trim().toUpperCase(),
        nilai_diskon: Number(formData.nilai_diskon),
        min_transaksi: Number(formData.min_transaksi || 0),
        maks_diskon: formData.maks_diskon ? Number(formData.maks_diskon) : null,
        kuota: formData.kuota ? Number(formData.kuota) : null,
        berlaku_sampai: formData.berlaku_sampai || null,
      };

      if (editingItem) {
        await voucherService.update(editingItem.id, payload);
        toast.success('Voucher berhasil diperbarui');
      } else {
        await voucherService.create(payload);
        toast.success('Voucher baru berhasil ditambahkan');
      }
      setModalOpen(false);
      fetchVouchers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan voucher');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, kode) => {
    setConfirmDelete({ id, kode });
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await voucherService.delete(confirmDelete.id);
      toast.success('Voucher berhasil dihapus');
      setConfirmDelete(null);
      fetchVouchers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menghapus voucher');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Promosi &amp; Diskon</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Manajemen Voucher
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Atur kode voucher potongan harga yang dapat digunakan penyewa saat pembayaran
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Voucher</span>
        </button>
      </div>

      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : vouchers.length === 0 ? (
          <EmptyState
            title="Belum Ada Voucher"
            description="Buat kode voucher diskon untuk menarik lebih banyak penyewa lapangan."
            actionText="Tambah Voucher"
            onAction={() => handleOpenModal()}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500 bg-[#F6F5F1]/60">
                  <th className="py-3.5 px-5 font-medium">Kode &amp; Nama</th>
                  <th className="py-3.5 px-5 font-medium">Potongan</th>
                  <th className="py-3.5 px-5 font-medium">Min. Transaksi</th>
                  <th className="py-3.5 px-5 font-medium">Kuota</th>
                  <th className="py-3.5 px-5 font-medium">Berlaku Sampai</th>
                  <th className="py-3.5 px-5 font-medium">Status</th>
                  <th className="py-3.5 px-5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {vouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-[#F6F5F1]/50 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2.5">
                        <Ticket className="w-4 h-4 text-stone-400 flex-shrink-0" />
                        <div>
                          <p className="font-mono font-semibold text-[#181816]">{v.kode}</p>
                          <p className="text-xs text-stone-500">{v.nama}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5 font-medium text-[#181816]">
                      {v.tipe_diskon === 'persen'
                        ? `${v.nilai_diskon}%${v.maks_diskon ? ` (maks ${formatRupiah(v.maks_diskon)})` : ''}`
                        : formatRupiah(v.nilai_diskon)}
                    </td>
                    <td className="py-4 px-5 text-stone-600">
                      {Number(v.min_transaksi) > 0 ? formatRupiah(v.min_transaksi) : 'Tanpa minimal'}
                    </td>
                    <td className="py-4 px-5 text-stone-600 font-mono text-xs">
                      {v.kuota ? `${v.terpakai || 0} / ${v.kuota}` : `${v.terpakai || 0} / ∞`}
                    </td>
                    <td className="py-4 px-5 text-stone-600 text-xs whitespace-nowrap">
                      {v.berlaku_sampai ? formatDateIndo(v.berlaku_sampai) : 'Selamanya'}
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[11px] font-medium border ${
                          v.status === 'aktif'
                            ? 'bg-stone-100 text-[#181816] border-stone-300'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {v.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleOpenModal(v)}
                          className="text-xs text-stone-600 hover:text-[#181816] border-b border-stone-300 hover:border-[#181816] pb-0.5 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(v.id, v.kode)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white border border-stone-300 shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="font-serif text-2xl text-[#181816]">
                {editingItem ? 'Edit Voucher' : 'Tambah Voucher Baru'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-stone-400 hover:text-[#181816] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Kode Voucher *
                  </label>
                  <input
                    type="text"
                    value={formData.kode}
                    onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
                    placeholder="Contoh: HEMAT20"
                    className="w-full px-3.5 py-2.5 text-xs font-mono uppercase border border-stone-300 focus:outline-none focus:border-[#181816]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Status *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] bg-white"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Nama / Keterangan Promo *
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Contoh: Diskon Akhir Pekan"
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Tipe Diskon *
                  </label>
                  <select
                    value={formData.tipe_diskon}
                    onChange={(e) => setFormData({ ...formData, tipe_diskon: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] bg-white"
                  >
                    <option value="nominal">Nominal (Rp)</option>
                    <option value="persen">Persentase (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Nilai Diskon *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.nilai_diskon}
                    onChange={(e) => setFormData({ ...formData, nilai_diskon: e.target.value })}
                    placeholder={formData.tipe_diskon === 'persen' ? 'Contoh: 15' : 'Contoh: 20000'}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Min. Transaksi (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.min_transaksi}
                    onChange={(e) => setFormData({ ...formData, min_transaksi: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Maks. Diskon (Opsional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.maks_diskon}
                    onChange={(e) => setFormData({ ...formData, maks_diskon: e.target.value })}
                    placeholder="Kosongkan jika tanpa batas"
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Kuota Pemakaian (Opsional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.kuota}
                    onChange={(e) => setFormData({ ...formData, kuota: e.target.value })}
                    placeholder="Kosongkan jika unlimited"
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Berlaku Sampai (Opsional)
                  </label>
                  <input
                    type="date"
                    value={formData.berlaku_sampai}
                    onChange={(e) => setFormData({ ...formData, berlaku_sampai: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                </div>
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
                  {submitting ? 'Menyimpan...' : 'Simpan Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Hapus Voucher"
        message={`Yakin ingin menghapus voucher "${confirmDelete?.kode}"?`}
        confirmText="Ya, Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
