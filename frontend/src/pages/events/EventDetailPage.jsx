import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { EventStatusBadge, BudgetBadge, TransactionTypeBadge } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatCard from '../../components/common/StatCard';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Target,
  TrendingUp,
  TrendingDown,
  Wallet,
  Scale,
  Plus,
  Receipt,
  Eye,
  FileSpreadsheet
} from 'lucide-react';
import toast from 'react-hot-toast';

const EventDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEventDetail = async () => {
      try {
        setLoading(true);
        const [eventRes, txRes] = await Promise.all([
          api.get(`/events/${id}`),
          api.get(`/transactions?event_id=${id}&limit=100`)
        ]);

        if (eventRes.data?.success) setEvent(eventRes.data.data);
        if (txRes.data?.success) setTransactions(txRes.data.data.transactions);
      } catch (err) {
        toast.error('Event tidak ditemukan atau gagal dimuat.');
        navigate('/events');
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetail();
  }, [id, navigate]);

  if (loading) {
    return <LoadingSpinner text="Memuat rincian event..." />;
  }

  if (!event) return null;

  const balance = parseFloat(event.remaining_balance || 0);
  const income = parseFloat(event.total_income || 0);
  const expense = parseFloat(event.total_expense || 0);

  return (
    <div className="space-y-6">
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <Link
            to="/events"
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <EventStatusBadge status={event.status} />
              <BudgetBadge status={event.budget_status} />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{event.name}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/reports?event_id=${event.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Lihat Laporan Keuangan</span>
          </Link>
          <Link
            to={`/transactions?event_id=${event.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Transaksi</span>
          </Link>
        </div>
      </div>

      {/* Event Details Card */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>
              <strong>Jadwal:</strong> {formatDateIndo(event.start_date)} - {formatDateIndo(event.end_date)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400" />
            <span>
              <strong>Lokasi:</strong> {event.location || '-'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <Target className="w-4 h-4 text-slate-400" />
            <span>
              <strong>Target Anggaran:</strong> {formatRupiah(event.budget_target)}
            </span>
          </div>
        </div>

        {event.description && (
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800">Deskripsi: </span>
            {event.description}
          </div>
        )}
      </div>

      {/* 4 Financial Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Pemasukan"
          value={formatRupiah(income)}
          icon={TrendingUp}
          variant="success"
        />
        <StatCard
          title="Total Pengeluaran"
          value={formatRupiah(expense)}
          icon={TrendingDown}
          variant="danger"
        />
        <StatCard
          title="Sisa Dana (Saldo)"
          value={formatRupiah(balance)}
          icon={Wallet}
          variant={balance > 0 ? 'success' : balance < 0 ? 'danger' : 'default'}
        />
        <StatCard
          title="Status Anggaran"
          value={event.budget_status}
          icon={Scale}
          badge={<BudgetBadge status={event.budget_status} />}
          variant={
            event.budget_status === 'SURPLUS'
              ? 'success'
              : event.budget_status === 'DEFISIT'
              ? 'danger'
              : 'warning'
          }
        />
      </div>

      {/* Transactions in this Event */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800">Daftar Transaksi Event</h3>
            <p className="text-xs text-slate-400">Rincian seluruh pos pemasukan dan pengeluaran</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
            {transactions.length} Transaksi Tercatat
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">No. Bukti</th>
                <th className="px-5 py-3">Nama Pos Anggaran</th>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3">Jenis</th>
                <th className="px-5 py-3 text-right">Qty</th>
                <th className="px-5 py-3 text-right">Harga Satuan</th>
                <th className="px-5 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length > 0 ? (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-3 whitespace-nowrap text-slate-600 font-medium">
                      {formatDateIndo(tx.transaction_date)}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-500">
                      {tx.receipt_number || '-'}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {tx.title}
                      {tx.description && (
                        <p className="text-[11px] text-slate-400 font-normal">{tx.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                        {tx.category_name}
                      </span>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <TransactionTypeBadge type={tx.transaction_type} />
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-slate-600">
                      {tx.item_qty}
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-slate-600">
                      {formatRupiah(tx.unit_price)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-bold whitespace-nowrap ${
                        tx.transaction_type === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tx.transaction_type === 'pemasukan' ? '+' : '-'} {formatRupiah(tx.subtotal)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="px-5 py-10 text-center text-slate-400">
                    Belum ada transaksi pada event ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EventDetailPage;
