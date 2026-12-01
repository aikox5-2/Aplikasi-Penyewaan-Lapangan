import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { formatRupiah } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Tags,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  TrendingUp,
  TrendingDown,
  X,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CategoriesPage = () => {
  const { isAdmin, isBendahara } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteCategoryData, setDeleteCategoryData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm({
    defaultValues: {
      type: 'pengeluaran',
      color: '#4F46E5'
    }
  });

  const watchColor = watch('color');

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (typeFilter) params.append('type', typeFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/categories?${params.toString()}`);
      if (res.data?.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      toast.error('Gagal memuat kategori.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [typeFilter, search]);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    reset({
      name: '',
      type: 'pengeluaran',
      description: '',
      color: '#4F46E5'
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setValue('name', cat.name);
    setValue('type', cat.type);
    setValue('description', cat.description || '');
    setValue('color', cat.color || '#4F46E5');
    setIsFormOpen(true);
  };

  const onSubmitForm = async (data) => {
    try {
      setIsSubmitting(true);
      if (editingCategory) {
        await api.put(`/categories/${editingCategory.id}`, data);
        toast.success('Kategori berhasil diperbarui!');
      } else {
        await api.post('/categories', data);
        toast.success('Kategori baru berhasil dibuat!');
      }
      setIsFormOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan kategori.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteCategoryData) return;
    try {
      setIsSubmitting(true);
      await api.delete(`/categories/${deleteCategoryData.id}`);
      toast.success('Kategori berhasil dihapus.');
      setDeleteCategoryData(null);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menghapus kategori.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const incomeCategories = categories.filter((c) => c.type === 'pemasukan');
  const expenseCategories = categories.filter((c) => c.type === 'pengeluaran');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Manajemen Kategori</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola klasifikasi pos pemasukan dan pos pengeluaran anggaran sekolah.
          </p>
        </div>

        {(isAdmin || isBendahara) && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori Baru</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:outline-none"
          >
            <option value="">Semua Jenis (Pemasukan &amp; Pengeluaran)</option>
            <option value="pemasukan">Hanya Pemasukan</option>
            <option value="pengeluaran">Hanya Pengeluaran</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Memuat daftar kategori..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pemasukan Section */}
          {(!typeFilter || typeFilter === 'pemasukan') && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Kategori Pemasukan</h3>
                    <p className="text-[11px] text-slate-400">Pos aliran dana kas masuk</p>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {incomeCategories.length} Kategori
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {incomeCategories.map((cat) => (
                  <div key={cat.id} className="py-3 flex items-center justify-between gap-3 group">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3.5 h-3.5 rounded-md flex-shrink-0"
                        style={{ backgroundColor: cat.color || '#10b981' }}
                      />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{cat.name}</h4>
                        <p className="text-[11px] text-slate-400">{cat.description || '-'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-600 block">
                          {formatRupiah(cat.total_amount)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {cat.transaction_count} Transaksi
                        </span>
                      </div>

                      {(isAdmin || isBendahara) && (
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                          <button
                            onClick={() => handleOpenEdit(cat)}
                            className="p-1 text-slate-400 hover:text-blue-600 rounded"
                            title="Edit Kategori"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteCategoryData(cat)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                              title="Hapus Kategori"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pengeluaran Section */}
          {(!typeFilter || typeFilter === 'pengeluaran') && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                    <TrendingDown className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Kategori Pengeluaran</h3>
                    <p className="text-[11px] text-slate-400">Pos alokasi belanja kegiatan</p>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {expenseCategories.length} Kategori
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {expenseCategories.map((cat) => (
                  <div key={cat.id} className="py-3 flex items-center justify-between gap-3 group">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3.5 h-3.5 rounded-md flex-shrink-0"
                        style={{ backgroundColor: cat.color || '#ef4444' }}
                      />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{cat.name}</h4>
                        <p className="text-[11px] text-slate-400">{cat.description || '-'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs font-bold text-rose-600 block">
                          {formatRupiah(cat.total_amount)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {cat.transaction_count} Transaksi
                        </span>
                      </div>

                      {(isAdmin || isBendahara) && (
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                          <button
                            onClick={() => handleOpenEdit(cat)}
                            className="p-1 text-slate-400 hover:text-blue-600 rounded"
                            title="Edit Kategori"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteCategoryData(cat)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                              title="Hapus Kategori"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  {editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Kategori *
                  </label>
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none"
                    {...register('type', { required: 'Pilih jenis' })}
                  >
                    <option value="pengeluaran">Pengeluaran (-)</option>
                    <option value="pemasukan">Pemasukan (+)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kategori *
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Perlengkapan atau Sponsor"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    {...register('name', { required: 'Nama kategori wajib diisi' })}
                  />
                  {errors.name && (
                    <p className="text-[11px] text-rose-500 mt-1">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Warna Penanda (Hex Code)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      className="w-8 h-8 rounded border border-slate-200 p-0.5 cursor-pointer"
                      {...register('color')}
                    />
                    <input
                      type="text"
                      className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono uppercase focus:bg-white focus:outline-none"
                      {...register('color')}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan Deskripsi
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Penjelasan pos anggaran kategori ini..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    {...register('description')}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Menyimpan...' : editingCategory ? 'Perbarui' : 'Simpan Kategori'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deleteCategoryData}
        title="Hapus Kategori"
        message={`Apakah Anda yakin ingin menghapus kategori "${deleteCategoryData?.name}"? Jika kategori ini masih memiliki transaksi, sistem akan mencegah penghapusan.`}
        confirmText="Hapus Kategori"
        isLoading={isSubmitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteCategoryData(null)}
      />
    </div>
  );
};

export default CategoriesPage;
