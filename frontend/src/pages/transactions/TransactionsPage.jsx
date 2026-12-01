import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { TransactionTypeBadge } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  ArrowLeftRight,
  Plus,
  Search,
  Filter,
  Calendar,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  Paperclip,
  TrendingUp,
  TrendingDown,
  X,
  FileText,
  Download,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TransactionsPage = () => {
  const { isAdmin, isBendahara } = useAuth();
  const [searchParams] = useSearchParams();

  const [transactions, setTransactions] = useState([]);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, totalPages: 1, totalRecords: 0 });

  // Filters state
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(searchParams.get('event_id') || '');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('date_desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deleteTransactionData, setDeleteTransactionData] = useState(null);
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Hook
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      transaction_type: 'pengeluaran',
      item_qty: 1,
      unit_price: 0,
      transaction_date: new Date().toISOString().split('T')[0]
    }
  });

  const watchType = watch('transaction_type');
  const watchQty = watch('item_qty');
  const watchUnitPrice = watch('unit_price');

  // Live subtotal calculation
  const calculatedSubtotal = Math.max(0, (parseInt(watchQty || 0, 10)) * (parseFloat(watchUnitPrice || 0)));

  // Load supporting options: events and categories
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [evRes, catRes] = await Promise.all([
          api.get('/events?limit=100'),
          api.get('/categories')
        ]);
        if (evRes.data?.success) setEvents(evRes.data.data.events);
        if (catRes.data?.success) setCategories(catRes.data.data);
      } catch (e) {
        console.error('Failed to load metadata', e);
      }
    };
    loadMetadata();
  }, []);

  // Fetch transactions list
  const fetchTransactions = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', 12);
      if (search) params.append('search', search);
      if (selectedEvent) params.append('event_id', selectedEvent);
      if (selectedType) params.append('transaction_type', selectedType);
      if (selectedCategory) params.append('category_id', selectedCategory);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      if (sort) params.append('sort', sort);

      const res = await api.get(`/transactions?${params.toString()}`);
      if (res.data?.success) {
        setTransactions(res.data.data.transactions);
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      toast.error('Gagal memuat transaksi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(1);
  }, [search, selectedEvent, selectedType, selectedCategory, startDate, endDate, sort]);

  // Open Add Transaction Form Modal
  const handleOpenAdd = () => {
    setEditingTransaction(null);
    reset({
      event_id: selectedEvent || (events[0]?.id || ''),
      category_id: '',
      title: '',
      transaction_type: 'pengeluaran',
      item_qty: 1,
      unit_price: '',
      transaction_date: new Date().toISOString().split('T')[0],
      receipt_number: '',
      description: ''
    });
    setIsFormOpen(true);
  };

  // Open Edit Transaction Form Modal
  const handleOpenEdit = (tx) => {
    setEditingTransaction(tx);
    setValue('event_id', tx.event_id);
    setValue('category_id', tx.category_id);
    setValue('title', tx.title);
    setValue('transaction_type', tx.transaction_type);
    setValue('item_qty', tx.item_qty);
    setValue('unit_price', tx.unit_price);
    setValue('transaction_date', tx.transaction_date?.split('T')[0] || '');
    setValue('receipt_number', tx.receipt_number || '');
    setValue('description', tx.description || '');
    setIsFormOpen(true);
  };

  // Submit Add / Edit Form (Handles FormData for Multer file upload)
  const onSubmitForm = async (data) => {
    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('event_id', data.event_id);
      formData.append('category_id', data.category_id);
      formData.append('title', data.title);
      formData.append('transaction_type', data.transaction_type);
      formData.append('item_qty', data.item_qty);
      formData.append('unit_price', data.unit_price);
      formData.append('transaction_date', data.transaction_date);
      if (data.receipt_number) formData.append('receipt_number', data.receipt_number);
      if (data.description) formData.append('description', data.description);

      if (data.receipt_file && data.receipt_file[0]) {
        formData.append('receipt_file', data.receipt_file[0]);
      }

      const headers = { 'Content-Type': 'multipart/form-data' };

      if (editingTransaction) {
        await api.put(`/transactions/${editingTransaction.id}`, formData, { headers });
        toast.success('Transaksi berhasil diperbarui!');
      } else {
        await api.post('/transactions', formData, { headers });
        toast.success('Transaksi berhasil dicatat!');
      }

      setIsFormOpen(false);
      fetchTransactions(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan transaksi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTransactionData) return;
    try {
      setIsSubmitting(true);
      await api.delete(`/transactions/${deleteTransactionData.id}`);
      toast.success('Transaksi berhasil dihapus.');
      setDeleteTransactionData(null);
      fetchTransactions(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menghapus transaksi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered categories according to current selected transaction type in form
  const formCategories = categories.filter((c) => c.type === watchType);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Manajemen Transaksi</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pencatatan pos anggaran pemasukan dan pengeluaran secara terinci dengan kalkulasi subtotal otomatis.
          </p>
        </div>

        {(isAdmin || isBendahara) && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Transaksi Baru</span>
          </button>
        )}
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari pos anggaran, no. bukti..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Filter Event */}
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:bg-white focus:outline-none"
          >
            <option value="">Semua Event</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>

          {/* Filter Type */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:bg-white focus:outline-none"
          >
            <option value="">Semua Jenis (Pemasukan &amp; Pengeluaran)</option>
            <option value="pemasukan">Hanya Pemasukan (+)</option>
            <option value="pengeluaran">Hanya Pengeluaran (-)</option>
          </select>

          {/* Filter Category */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:bg-white focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.type})
              </option>
            ))}
          </select>
        </div>

        {/* Date range & sorting row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Rentang Tanggal:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs focus:outline-none"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs focus:outline-none"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-slate-400 hover:text-slate-600 underline text-[11px]"
              >
                Reset Tanggal
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Urutkan:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="date_desc">Tanggal Terbaru</option>
              <option value="date_asc">Tanggal Terlama</option>
              <option value="amount_desc">Nominal Tertinggi</option>
              <option value="amount_asc">Nominal Terendah</option>
              <option value="title_asc">Nama Pos (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transactions Table Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12">
            <LoadingSpinner text="Memuat data transaksi..." />
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center">
            <ArrowLeftRight className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Tidak ada transaksi ditemukan</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {search || selectedEvent || selectedType || selectedCategory
                ? 'Tidak ada transaksi yang cocok dengan kriteria filter Anda.'
                : 'Belum ada transaksi dicatat. Klik "Catat Transaksi Baru" untuk memulai.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200/80">
                <tr>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">No. Bukti</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Pos Anggaran &amp; Keterangan</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Jenis</th>
                  <th className="px-4 py-3.5 text-right">Qty</th>
                  <th className="px-4 py-3.5 text-right">Harga Satuan</th>
                  <th className="px-4 py-3.5 text-right">Subtotal</th>
                  <th className="px-4 py-3.5 text-center">Bukti</th>
                  {(isAdmin || isBendahara) && <th className="px-4 py-3.5 text-center">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 font-medium">
                      {formatDateIndo(tx.transaction_date)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {tx.receipt_number || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium max-w-[130px] truncate" title={tx.event_name}>
                      {tx.event_name}
                    </td>
                    <td className="px-4 py-3 max-w-[200px]">
                      <p className="font-semibold text-slate-900">{tx.title}</p>
                      {tx.description && (
                        <p className="text-[11px] text-slate-400 font-normal truncate" title={tx.description}>
                          {tx.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                        {tx.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <TransactionTypeBadge type={tx.transaction_type} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-600">
                      {tx.item_qty}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-600 whitespace-nowrap">
                      {formatRupiah(tx.unit_price)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                        tx.transaction_type === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tx.transaction_type === 'pemasukan' ? '+' : '-'} {formatRupiah(tx.subtotal)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {tx.attachment_count > 0 ? (
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.get(`/transactions/${tx.id}`);
                              if (res.data?.data?.attachments?.length > 0) {
                                setPreviewAttachment(res.data.data.attachments[0]);
                              } else {
                                toast('Tidak ada file lampiran fisik.');
                              }
                            } catch (e) {
                              toast.error('Gagal memuat lampiran.');
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 transition"
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>Lihat ({tx.attachment_count})</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-xs">-</span>
                      )}
                    </td>

                    {(isAdmin || isBendahara) && (
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(tx)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                            title="Edit Transaksi"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTransactionData(tx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition"
                            title="Hapus Transaksi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Menampilkan {transactions.length} dari {pagination.totalRecords} total transaksi
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => fetchTransactions(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition"
              >
                Sebelumnya
              </button>
              <span className="px-2 font-medium text-slate-700">
                {pagination.page} / {pagination.totalPages}
              </span>
              <button
                onClick={() => fetchTransactions(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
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
              className="relative bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 border border-slate-200 z-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  {editingTransaction ? 'Edit Data Transaksi' : 'Catat Transaksi Baru'}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4 mt-4">
                {/* Transaction Type Radio Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Transaksi *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        watchType === 'pemasukan'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-2 ring-emerald-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="radio"
                        value="pemasukan"
                        className="hidden"
                        {...register('transaction_type')}
                      />
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      <span>PEMASUKAN (+)</span>
                    </label>

                    <label
                      className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        watchType === 'pengeluaran'
                          ? 'bg-rose-50 border-rose-500 text-rose-700 ring-2 ring-rose-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="radio"
                        value="pengeluaran"
                        className="hidden"
                        {...register('transaction_type')}
                      />
                      <TrendingDown className="w-4 h-4 text-rose-600" />
                      <span>PENGELUARAN (-)</span>
                    </label>
                  </div>
                </div>

                {/* Event & Category Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Event Terkait *
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                      {...register('event_id', { required: 'Pilih event terkait' })}
                    >
                      <option value="">-- Pilih Event --</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.name}
                        </option>
                      ))}
                    </select>
                    {errors.event_id && (
                      <p className="text-[11px] text-rose-500 mt-1">{errors.event_id.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kategori {watchType === 'pemasukan' ? '(Pemasukan)' : '(Pengeluaran)'} *
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                      {...register('category_id', { required: 'Pilih kategori' })}
                    >
                      <option value="">-- Pilih Kategori --</option>
                      {formCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    {errors.category_id && (
                      <p className="text-[11px] text-rose-500 mt-1">{errors.category_id.message}</p>
                    )}
                  </div>
                </div>

                {/* Title Pos Anggaran */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pos Anggaran / Transaksi *
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Sewa Sound System & Panggung 2 Hari"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    {...register('title', { required: 'Nama pos anggaran wajib diisi' })}
                  />
                  {errors.title && (
                    <p className="text-[11px] text-rose-500 mt-1">{errors.title.message}</p>
                  )}
                </div>

                {/* Formula: Qty, Unit Price & Auto Subtotal */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Jumlah Satuan (Qty) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('item_qty', {
                        required: 'Qty wajib diisi',
                        min: { value: 1, message: 'Minimal 1' }
                      })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Harga Satuan (Rp) *
                    </label>
                    <input
                      type="number"
                      step="1000"
                      min="0.01"
                      placeholder="0"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('unit_price', {
                        required: 'Harga satuan wajib diisi',
                        min: { value: 0.01, message: 'Harus > 0' }
                      })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Subtotal (Otomatis)
                    </label>
                    <div className="px-3 py-1.5 bg-emerald-50/80 border border-emerald-200 rounded-lg text-xs font-bold text-emerald-800 truncate">
                      {formatRupiah(calculatedSubtotal)}
                    </div>
                  </div>
                </div>

                {/* Date & Receipt Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal Transaksi *
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('transaction_date', { required: 'Tanggal transaksi wajib diisi' })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nomor Bukti Transaksi / Nota
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: NOTA-SND-101"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                      {...register('receipt_number')}
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan Tambahan
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Catatan detail mengenai item transaksi..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    {...register('description')}
                  />
                </div>

                {/* File Upload Attachment */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unggah Bukti Transaksi (Struk / Nota / Kwitansi / PDF)
                  </label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                    {...register('receipt_file')}
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Maksimal 5 MB. Format: JPG, PNG, WEBP, PDF.</p>
                </div>

                {/* Form Buttons */}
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
                    {isSubmitting ? 'Menyimpan...' : editingTransaction ? 'Perbarui Transaksi' : 'Simpan Transaksi'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deleteTransactionData}
        title="Hapus Transaksi"
        message={`Apakah Anda yakin ingin menghapus transaksi "${deleteTransactionData?.title}" senilai ${formatRupiah(
          deleteTransactionData?.subtotal
        )}? Seluruh sisa saldo dan neraca event akan otomatis disesuaikan.`}
        confirmText="Hapus Transaksi"
        isLoading={isSubmitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTransactionData(null)}
      />

      {/* Preview Attachment Modal */}
      <AnimatePresence>
        {previewAttachment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewAttachment(null)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-5 border border-slate-200 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-bold text-slate-800">
                    {previewAttachment.original_name}
                  </span>
                </div>
                <button
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="my-4 max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                {previewAttachment.mime_type.startsWith('image/') ? (
                  <img
                    src={`http://localhost:5000${previewAttachment.file_path}`}
                    alt="Bukti Transaksi"
                    className="max-h-[60vh] object-contain rounded-lg shadow-sm"
                  />
                ) : (
                  <div className="p-8 text-center">
                    <FileText className="w-16 h-16 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs text-slate-600 mb-4">{previewAttachment.original_name}</p>
                    <a
                      href={`http://localhost:5000${previewAttachment.file_path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
                    >
                      <Download className="w-4 h-4" />
                      <span>Buka Dokumen PDF</span>
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TransactionsPage;
