import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { BudgetBadge } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatCard from '../../components/common/StatCard';
import {
  LineChart as LineChartIcon,
  TrendingUp,
  TrendingDown,
  Wallet,
  Scale,
  Award,
  ArrowUp,
  ArrowDown,
  Percent,
  CalendarDays,
  Filter,
  BarChart2,
  PieChart as PieIcon,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { motion } from 'framer-motion';

const AnalysisPage = () => {
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [trends, setTrends] = useState([]);
  const [events, setEvents] = useState([]);

  // Filters
  const [selectedEvent, setSelectedEvent] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/events?limit=50');
        if (res.data?.success) setEvents(res.data.data.events);
      } catch (e) {}
    };
    fetchEvents();
  }, []);

  const fetchAnalysisData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedEvent !== 'all') params.append('event_id', selectedEvent);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const query = params.toString() ? `?${params.toString()}` : '';

      const [summaryRes, trendsRes] = await Promise.all([
        api.get(`/analysis/summary${query}`),
        api.get(`/analysis/trends${query}`)
      ]);

      if (summaryRes.data?.success) setAnalysis(summaryRes.data.data);
      if (trendsRes.data?.success) setTrends(trendsRes.data.data);
    } catch (err) {
      console.error('Failed to load analysis', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysisData();
  }, [selectedEvent, startDate, endDate]);

  const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#8B5CF6', '#EC4899', '#6B7280', '#64748B'];

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Analisis Anggaran &amp; Keuangan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluasi mendalam efisiensi pos pengeluaran, perbandingan realisasi, dan deteksi deviasi anggaran.
          </p>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs shadow-sm">
            <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2 py-1 rounded-lg text-xs shadow-sm">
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
      </div>

      {loading && !analysis ? (
        <LoadingSpinner text="Menganalisis data keuangan..." />
      ) : (
        <>
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Pemasukan"
              value={formatRupiah(analysis?.total_income || 0)}
              subtitle="Realisasi penerimaan dana"
              icon={TrendingUp}
              variant="success"
            />
            <StatCard
              title="Total Pengeluaran"
              value={formatRupiah(analysis?.total_expense || 0)}
              subtitle="Realisasi belanja kegiatan"
              icon={TrendingDown}
              variant="danger"
            />
            <StatCard
              title="Sisa Kas (Saldo)"
              value={formatRupiah(analysis?.remaining_balance || 0)}
              subtitle="Net Surplus / Defisit"
              icon={Wallet}
              variant={(analysis?.remaining_balance || 0) >= 0 ? 'success' : 'danger'}
            />
            <StatCard
              title="Status Neraca"
              value={analysis?.budget_status || 'IMPAS'}
              subtitle={`Rata-rata: ${formatRupiah(analysis?.avg_transaction_value || 0)}/transaksi`}
              icon={Scale}
              badge={<BudgetBadge status={analysis?.budget_status} />}
              variant={
                analysis?.budget_status === 'SURPLUS'
                  ? 'success'
                  : analysis?.budget_status === 'DEFISIT'
                  ? 'danger'
                  : 'warning'
              }
            />
          </div>

          {/* Deep Insight Cards: Largest vs Smallest Expense */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Largest Expense Item */}
            <div className="bg-white p-4 rounded-xl border border-rose-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1 mb-1">
                  <ArrowUp className="w-3.5 h-3.5" />
                  Pengeluaran Terbesar
                </span>
                <h4 className="text-sm font-bold text-slate-800 leading-tight line-clamp-1">
                  {analysis?.largest_expense?.title || '-'}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Kategori: {analysis?.largest_expense?.category_name || '-'}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-extrabold text-rose-600">
                  {formatRupiah(analysis?.largest_expense?.subtotal)}
                </span>
                <span className="text-slate-400 text-[11px]">
                  {formatDateIndo(analysis?.largest_expense?.transaction_date)}
                </span>
              </div>
            </div>

            {/* Smallest Expense Item */}
            <div className="bg-white p-4 rounded-xl border border-blue-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 flex items-center gap-1 mb-1">
                  <ArrowDown className="w-3.5 h-3.5" />
                  Pengeluaran Terkecil
                </span>
                <h4 className="text-sm font-bold text-slate-800 leading-tight line-clamp-1">
                  {analysis?.smallest_expense?.title || '-'}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Kategori: {analysis?.smallest_expense?.category_name || '-'}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-extrabold text-blue-600">
                  {formatRupiah(analysis?.smallest_expense?.subtotal)}
                </span>
                <span className="text-slate-400 text-[11px]">
                  {formatDateIndo(analysis?.smallest_expense?.transaction_date)}
                </span>
              </div>
            </div>

            {/* Top Category by Share */}
            <div className="bg-white p-4 rounded-xl border border-amber-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1 mb-1">
                  <Award className="w-3.5 h-3.5" />
                  Kategori Belanja Terbesar
                </span>
                <h4 className="text-base font-bold text-slate-800">
                  {analysis?.top_expense_category?.name || '-'}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Mendominasi {analysis?.top_expense_category?.percentage}% dari total pengeluaran
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 text-xs font-extrabold text-amber-700">
                {formatRupiah(analysis?.top_expense_category?.total_amount)}
              </div>
            </div>

            {/* Smallest Category by Share */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                  <Percent className="w-3.5 h-3.5" />
                  Kategori Belanja Terkecil
                </span>
                <h4 className="text-base font-bold text-slate-800">
                  {analysis?.bottom_expense_category?.name || '-'}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Alokasi {analysis?.bottom_expense_category?.percentage}% dari total pengeluaran
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 text-xs font-extrabold text-slate-700">
                {formatRupiah(analysis?.bottom_expense_category?.total_amount)}
              </div>
            </div>
          </div>

          {/* Charts Row: Composition & Net Cashflow Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Pie & Detailed Table */}
            <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm flex flex-col">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <PieIcon className="w-4 h-4 text-emerald-600" />
                  Distribusi Alokasi Pengeluaran per Kategori
                </h3>
                <p className="text-xs text-slate-400">Porsi anggaran tiap bidang kegiatan</p>
              </div>

              <div className="h-60 w-full">
                {analysis?.categories_breakdown?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analysis.categories_breakdown}
                        dataKey="total_amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={85}
                        paddingAngle={3}
                      >
                        {analysis.categories_breakdown.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.color || COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatRupiah(val)}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Tidak ada pengeluaran pada filter ini.
                  </div>
                )}
              </div>

              {/* Table breakdown */}
              <div className="mt-3 overflow-x-auto border-t border-slate-100 pt-3">
                <table className="w-full text-xs text-left">
                  <thead className="text-[11px] font-bold text-slate-400 uppercase">
                    <tr>
                      <th className="pb-2">Kategori</th>
                      <th className="pb-2 text-center">Jumlah Transaksi</th>
                      <th className="pb-2 text-right">Total Nominal</th>
                      <th className="pb-2 text-right">Porsi (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {analysis?.categories_breakdown?.map((cat, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 flex items-center gap-2 text-slate-700">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: cat.color || COLORS[idx % COLORS.length] }}
                          />
                          <span>{cat.name}</span>
                        </td>
                        <td className="py-1.5 text-center text-slate-500">{cat.count}</td>
                        <td className="py-1.5 text-right font-bold text-slate-800">
                          {formatRupiah(cat.total_amount)}
                        </td>
                        <td className="py-1.5 text-right font-semibold text-slate-600">
                          {cat.percentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Line Chart: Net Cashflow Trends */}
            <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-emerald-600" />
                    Tren Arus Kas Bersih (Net Cashflow)
                  </h3>
                  <p className="text-xs text-slate-400">Pemasukan vs Pengeluaran per hari kegiatan</p>
                </div>

                <div className="h-64 w-full">
                  {trends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(v) => formatDateIndo(v)}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(v) => `Rp${(v / 1000).toLocaleString('id-ID')}k`}
                          tick={{ fontSize: 10, fill: '#94a3b8' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(v, name) => [
                            formatRupiah(v),
                            name === 'income' ? 'Pemasukan' : 'Pengeluaran'
                          ]}
                          labelFormatter={(l) => formatDateIndo(l)}
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            fontSize: '12px'
                          }}
                        />
                        <Legend
                          formatter={(value) => (value === 'income' ? 'Pemasukan' : 'Pengeluaran')}
                          wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                        />
                        <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      Tidak ada tren data pada periode ini.
                    </div>
                  )}
                </div>
              </div>

              {/* Analytical Summary Note */}
              <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Kesimpulan Analisis Finansial:</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Berdasarkan kalkulasi formula tugas besar, sisa dana event saat ini mencapai{' '}
                  <strong className="text-slate-900">{formatRupiah(analysis?.remaining_balance)}</strong>{' '}
                  dengan predikat status neraca <strong>{analysis?.budget_status}</strong>. Pos perlengkapan
                  menjadi komponen pengeluaran terbesar yang menyerap porsi anggaran paling signifikan.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AnalysisPage;
