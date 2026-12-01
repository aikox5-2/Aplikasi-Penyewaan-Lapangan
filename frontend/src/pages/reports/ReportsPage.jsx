import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { formatRupiah, formatDateIndo, formatDateTimeIndo } from '../../utils/formatters';
import { BudgetBadge, TransactionTypeBadge } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  FileText,
  Printer,
  Download,
  Filter,
  Calendar,
  Building,
  CheckCircle,
  FileSpreadsheet,
  CalendarDays
} from 'lucide-react';
import toast from 'react-hot-toast';

const ReportsPage = () => {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedEvent, setSelectedEvent] = useState(searchParams.get('event_id') || '1');
  const [selectedType, setSelectedType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Report Data
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);

  // Fetch Events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/events?limit=50');
        if (res.data?.success) setEvents(res.data.data.events);
      } catch (e) {}
    };
    fetchEvents();
  }, []);

  // Fetch Report Data
  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedEvent && selectedEvent !== 'all') params.append('event_id', selectedEvent);
      if (selectedType) params.append('transaction_type', selectedType);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const query = params.toString() ? `?${params.toString()}` : '';

      const [summaryRes, txRes] = await Promise.all([
        api.get(`/reports/summary${query}`),
        api.get(`/reports/transactions${query}`)
      ]);

      if (summaryRes.data?.success) setSummary(summaryRes.data.data);
      if (txRes.data?.success) setTransactions(txRes.data.data);
    } catch (err) {
      toast.error('Gagal memuat data laporan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedEvent, selectedType, startDate, endDate]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const params = new URLSearchParams();
    if (selectedEvent && selectedEvent !== 'all') params.append('event_id', selectedEvent);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    params.append('format', 'csv');

    window.open(`http://localhost:5000/api/reports/export?${params.toString()}`, '_blank');
    toast.success('Mengunduh laporan file CSV/Excel...');
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions (Hidden on Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Laporan Keuangan Event
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cetak laporan pertanggungjawaban (LPJ), ekspor file CSV/Excel, dan arsip neraca anggaran.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Excel/CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar (Hidden on Print) */}
      <div className="no-print bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Event Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
            <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="bg-transparent text-slate-700 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-transparent text-slate-700 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="">Semua Transaksi (Pemasukan &amp; Pengeluaran)</option>
              <option value="pemasukan">Hanya Pemasukan</option>
              <option value="pengeluaran">Hanya Pengeluaran</option>
            </select>
          </div>

          {/* Date range */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-slate-700 focus:outline-none text-xs"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-slate-700 focus:outline-none text-xs"
            />
          </div>
        </div>

        <span className="text-[11px] text-slate-400">
          Format cetak ramah printer A4 (Ctrl + P / Tombol Cetak)
        </span>
      </div>

      {/* Official Report Document Container */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-lg p-8 sm:p-12 print:p-0 print:border-none print:shadow-none max-w-5xl mx-auto">
        {loading ? (
          <LoadingSpinner text="Menyiapkan lembar laporan keuangan..." />
        ) : (
          <div className="space-y-6">
            {/* Kop Surat Resmi Sekolah */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between text-center sm:text-left gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-2xl flex-shrink-0">
                  <Building className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-lg font-black uppercase tracking-wider text-slate-900">
                    PANITIA PELAKSANA KEGIATAN &amp; KESISWAAN
                  </h2>
                  <h3 className="text-base font-bold text-slate-800">
                    SMA NEGERI 1 TELADAN INDONESIA
                  </h3>
                  <p className="text-xs text-slate-500">
                    Jl. Pendidikan No. 45, Kompleks Pelajar Sekolah Teladan • Telp: (021) 7890123
                  </p>
                </div>
              </div>

              <div className="hidden sm:block text-right text-xs text-slate-500">
                <p className="font-semibold text-slate-800 uppercase">Dokumen Resmi LPJ</p>
                <p>Kode: LPJ/UUK/{new Date().getFullYear()}</p>
                <p>Tanggal Cetak: {formatDateIndo(new Date().toISOString())}</p>
              </div>
            </div>

            {/* Title of Document */}
            <div className="text-center py-2">
              <h2 className="text-xl font-extrabold text-slate-900 uppercase tracking-tight">
                LAPORAN PERTANGGUNGJAWABAN REALISASI ANGGARAN
              </h2>
              <p className="text-xs font-semibold text-slate-600 mt-1 uppercase">
                {summary?.event?.name || 'SELURUH EVENT DAN KEGIATAN SEKOLAH'}
              </p>
            </div>

            {/* Event Metadata Box */}
            {summary?.event && (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block font-medium">Periode Pelaksanaan:</span>
                  <span className="font-bold text-slate-800">
                    {formatDateIndo(summary.event.start_date)} - {formatDateIndo(summary.event.end_date)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Lokasi Kegiatan:</span>
                  <span className="font-bold text-slate-800">{summary.event.location || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Target Anggaran Proposal:</span>
                  <span className="font-bold text-slate-800">{formatRupiah(summary.event.budget_target)}</span>
                </div>
              </div>
            )}

            {/* Financial Summary Stat Bar */}
            <div className="grid grid-cols-4 gap-3 p-4 bg-slate-900 text-white rounded-xl">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  Total Pemasukan
                </span>
                <span className="text-base font-extrabold text-emerald-400">
                  {formatRupiah(summary?.total_income)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  Total Pengeluaran
                </span>
                <span className="text-base font-extrabold text-rose-400">
                  {formatRupiah(summary?.total_expense)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  Sisa Saldo Kas
                </span>
                <span className="text-base font-extrabold text-white">
                  {formatRupiah(summary?.remaining_balance)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  Status Neraca
                </span>
                <span className="text-base font-extrabold text-amber-400">
                  {summary?.budget_status}
                </span>
              </div>
            </div>

            {/* Table of Transactions */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 w-10 text-center">No</th>
                    <th className="px-3 py-2.5">No. Bukti</th>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5">Uraian Pos Anggaran</th>
                    <th className="px-3 py-2.5">Kategori</th>
                    <th className="px-3 py-2.5">Jenis</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Harga Satuan</th>
                    <th className="px-3 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {transactions.map((tx, idx) => (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 text-center text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                        {tx.receipt_number || '-'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                        {formatDateIndo(tx.transaction_date)}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {tx.title}
                      </td>
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                        {tx.category_name}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap uppercase font-semibold text-[10px]">
                        <span
                          className={
                            tx.transaction_type === 'pemasukan' ? 'text-emerald-700' : 'text-rose-700'
                          }
                        >
                          {tx.transaction_type}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600">{tx.item_qty}</td>
                      <td className="px-3 py-2 text-right text-slate-600 whitespace-nowrap">
                        {formatRupiah(tx.unit_price)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-bold whitespace-nowrap ${
                          tx.transaction_type === 'pemasukan' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatRupiah(tx.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-800">
                  <tr>
                    <td colSpan="8" className="px-3 py-2 text-right uppercase text-[11px]">
                      Total Pemasukan:
                    </td>
                    <td className="px-3 py-2 text-right text-emerald-700">
                      {formatRupiah(summary?.total_income)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan="8" className="px-3 py-2 text-right uppercase text-[11px]">
                      Total Pengeluaran:
                    </td>
                    <td className="px-3 py-2 text-right text-rose-700">
                      {formatRupiah(summary?.total_expense)}
                    </td>
                  </tr>
                  <tr className="bg-slate-200">
                    <td colSpan="8" className="px-3 py-2.5 text-right uppercase text-[11px]">
                      Sisa Saldo Kas ({summary?.budget_status}):
                    </td>
                    <td className="px-3 py-2.5 text-right text-base text-slate-900">
                      {formatRupiah(summary?.remaining_balance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Signature Section */}
            <div className="pt-10 grid grid-cols-3 gap-6 text-center text-xs text-slate-800">
              <div className="space-y-16">
                <p>Mengetahui,<br /><strong>Ketua Panitia Pelaksana</strong></p>
                <div>
                  <p className="font-bold underline uppercase">Budi Santoso</p>
                  <p className="text-[11px] text-slate-500">NIS. 202410101</p>
                </div>
              </div>

              <div className="space-y-16">
                <p>Disusun oleh,<br /><strong>Bendahara Event</strong></p>
                <div>
                  <p className="font-bold underline uppercase">Siti Nurhaliza</p>
                  <p className="text-[11px] text-slate-500">NIS. 202410102</p>
                </div>
              </div>

              <div className="space-y-16">
                <p>Menyetujui,<br /><strong>Pembina OSIS / Kesiswaan</strong></p>
                <div>
                  <p className="font-bold underline uppercase">Ahmad Fauzi, M.Pd.</p>
                  <p className="text-[11px] text-slate-500">NIP. 19850712 201001 1 012</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
