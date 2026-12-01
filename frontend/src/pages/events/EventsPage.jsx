import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { EventStatusBadge, BudgetBadge } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Plus,
  Search,
  Filter,
  MapPin,
  Calendar,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  TrendingUp,
  TrendingDown,
  X,
  Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const EventsPage = () => {
  const { isAdmin, isBendahara } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, totalPages: 1, totalRecords: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('newest');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteEventData, setDeleteEventData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors }
  } = useForm();

  const fetchEvents = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', 9);
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      if (sort) params.append('sort', sort);

      const res = await api.get(`/events?${params.toString()}`);
      if (res.data?.success) {
        setEvents(res.data.data.events);
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      toast.error('Gagal memuat data event.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(1);
  }, [search, statusFilter, sort]);

  const handleOpenAdd = () => {
    setEditingEvent(null);
    reset({
      name: '',
      description: '',
      location: '',
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date().toISOString().split('T')[0],
      budget_target: 0,
      status: 'aktif'
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (ev) => {
    setEditingEvent(ev);
    setValue('name', ev.name);
    setValue('description', ev.description || '');
    setValue('location', ev.location || '');
    setValue('start_date', ev.start_date?.split('T')[0] || '');
    setValue('end_date', ev.end_date?.split('T')[0] || '');
    setValue('budget_target', ev.budget_target);
    setValue('status', ev.status);
    setIsFormOpen(true);
  };

  const onSubmitForm = async (data) => {
    try {
      setIsSubmitting(true);
      if (editingEvent) {
        await api.put(`/events/${editingEvent.id}`, data);
        toast.success('Event berhasil diperbarui!');
      } else {
        await api.post('/events', data);
        toast.success('Event baru berhasil ditambahkan!');
      }
      setIsFormOpen(false);
      fetchEvents(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteEventData) return;
    try {
      setIsSubmitting(true);
      await api.delete(`/events/${deleteEventData.id}`);
      toast.success('Event berhasil dihapus.');
      setDeleteEventData(null);
      fetchEvents(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menghapus event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Manajemen Event</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola kegiatan, jadwal pelaksanaan, target anggaran, dan pantau neraca keuangan event.
          </p>
        </div>

        {(isAdmin || isBendahara) && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Event Baru</span>
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama atau lokasi event..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="selesai">Selesai</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          {/* Sort */}
          <div className="bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-xs">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="budget_high">Target Anggaran Tertinggi</option>
              <option value="budget_low">Target Anggaran Terendah</option>
              <option value="name_asc">Nama (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      {loading ? (
        <LoadingSpinner text="Memuat daftar event..." />
      ) : events.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center">
          <CalendarDays className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Tidak ada event ditemukan</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {search || statusFilter ? 'Coba ubah kata kunci pencarian atau filter status.' : 'Mulai dengan menambahkan event baru untuk mencatat anggaran.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev, index) => {
            const balance = parseFloat(ev.remaining_balance || 0);
            const status = balance > 0 ? 'SURPLUS' : balance === 0 ? 'IMPAS' : 'DEFISIT';
            const income = parseFloat(ev.total_income || 0);
            const expense = parseFloat(ev.total_expense || 0);

            return (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5">
                  {/* Top tags */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <EventStatusBadge status={ev.status} />
                    <BudgetBadge status={status} />
                  </div>

                  {/* Title & Desc */}
                  <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-1 hover:text-emerald-600 transition">
                    <Link to={`/events/${ev.id}`}>{ev.name}</Link>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {ev.description || 'Tidak ada deskripsi event.'}
                  </p>

                  {/* Details meta */}
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{formatDateIndo(ev.start_date)} - {formatDateIndo(ev.end_date)}</span>
                    </div>
                    {ev.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Target className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>Target: {formatRupiah(ev.budget_target)}</span>
                    </div>
                  </div>

                  {/* Financial Mini Bar */}
                  <div className="mt-4 p-3 bg-slate-50 rounded-lg space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-emerald-700 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {formatRupiah(income)}
                      </span>
                      <span className="text-rose-700 flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" />
                        {formatRupiah(expense)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 font-bold">
                      <span className="text-slate-500">Sisa Kas:</span>
                      <span className={balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        {formatRupiah(balance)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-medium">
                    {ev.transaction_count || 0} Transaksi
                  </span>

                  <div className="flex items-center gap-1">
                    <Link
                      to={`/events/${ev.id}`}
                      className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-slate-200/70 rounded-lg transition"
                      title="Lihat Detail Event"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {(isAdmin || isBendahara) && (
                      <button
                        onClick={() => handleOpenEdit(ev)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-200/70 rounded-lg transition"
                        title="Edit Event"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => setDeleteEventData(ev)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-slate-200/70 rounded-lg transition"
                        title="Hapus Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs text-slate-500">
          <span>Menampilkan halaman {pagination.page} dari {pagination.totalPages}</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => fetchEvents(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => fetchEvents(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Event Modal */}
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
              className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  {editingEvent ? 'Edit Data Event' : 'Tambah Event Baru'}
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
                    Nama Event *
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Pentas Seni & Bazar Sekolah"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    {...register('name', { required: 'Nama event wajib diisi' })}
                  />
                  {errors.name && <p className="text-[11px] text-rose-500 mt-1">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lokasi Pelaksanaan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Lapangan Utama & Aula Sekolah"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    {...register('location')}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal Mulai *
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('start_date', { required: 'Tanggal mulai wajib diisi' })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal Selesai *
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('end_date', { required: 'Tanggal selesai wajib diisi' })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Anggaran (Rp)
                    </label>
                    <input
                      type="number"
                      step="1000"
                      min="0"
                      placeholder="0"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('budget_target')}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Status Event
                    </label>
                    <select
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      {...register('status')}
                    >
                      <option value="draft">Draft</option>
                      <option value="aktif">Aktif</option>
                      <option value="selesai">Selesai</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deskripsi Event
                  </label>
                  <textarea
                    rows="3"
                    placeholder="Tuliskan keterangan singkat mengenai tujuan kegiatan..."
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
                    {isSubmitting ? 'Menyimpan...' : editingEvent ? 'Simpan Perubahan' : 'Buat Event'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deleteEventData}
        title="Hapus Event"
        message={`Apakah Anda yakin ingin menghapus event "${deleteEventData?.name}"? Seluruh transaksi dan lampiran di dalamnya juga akan terhapus secara permanen.`}
        confirmText="Hapus Event"
        isLoading={isSubmitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteEventData(null)}
      />
    </div>
  );
};

export default EventsPage;
