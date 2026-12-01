import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { formatRupiah, formatDateIndo } from '../utils/formatters';
import StatCard from '../components/common/StatCard';
import { BudgetBadge, TransactionTypeBadge } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Scale,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  PieChart as PieIcon,
  BarChart3,
  CalendarDays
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
import { Link } from 'react-router-dom';

const DashboardPage = () => {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [events, setEvents] = useState([]);

  // Filters
  const [selectedEvent, setSelectedEvent] = useState('all');
  const [period, setPeriod] = useState('all'); // 'all', 'today', 'week', 'month', 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch all events for filter dropdown
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/events?limit=50');
        if (res.data?.success) {
          setEvents(res.data.data.events);
        }
      } catch (err) {
        console.error('Failed to load events list', err);
      }
    };
    fetchEvents();
  }, []);

  // Fetch Dashboard data whenever filters change
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedEvent !== 'all') params.append('event_id', selectedEvent);
      if (period !== 'all' && period !== 'custom') params.append('period', period);
      if (period === 'custom' && startDate && endDate) {
        params.append('start_date', startDate);
        params.append('end_date', endDate);
      }

      const queryString = params.toString() ? `?${params.toString()}` : '';

      const [summaryRes, chartsRes, recentRes] = await Promise.all([
        api.get(`/dashboard/summary${queryString}`),
        api.get(`/dashboard/charts${queryString}`),
        api.get(`/dashboard/recent-transactions${queryString}`)
      ]);

      if (summaryRes.data?.success) setSummary(summaryRes.data.data);
      if (chartsRes.data?.success) setCharts(chartsRes.data.data);
      if (recentRes.data?.success) setRecentTransactions(recentRes.data.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedEvent, period, startDate, endDate]);

  const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#8B5CF6', '#EC4899', '#6B7280', '#64748B'];

  return (
    <div className="space-y-6">
      {/* Top Banner & Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Dashboard Pengelolaan Anggaran
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ringkasan data keuangan, status kas, perbandingan realisasi, dan visualisasi event sekolah.
          </p>
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Event */}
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

          {/* Filter Period */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs shadow-sm">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Waktu</option>
              <option value="today">Hari Ini</option>
              <option value="week">Minggu Ini</option>
              <option value="month">Bulan Ini</option>
              <option value="custom">Rentang Kustom</option>
            </select>
          </div>

          {/* Custom Date Inputs if 'custom' */}
          {period === 'custom' && (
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
          )}
        </div>
      </div>

      {loading && !summary ? (
        <LoadingSpinner text="Memuat ringkasan data anggaran..." />
      ) : (
        <>
          {/* 5 Core Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              title="Total Pemasukan"
              value={formatRupiah(summary?.total_income || 0)}
              subtitle={`${summary?.income_count || 0} transaksi pemasukan`}
              icon={TrendingUp}
              variant="success"
              delay={1}
            />

            <StatCard
              title="Total Pengeluaran"
              value={formatRupiah(summary?.total_expense || 0)}
              subtitle={`${summary?.expense_count || 0} transaksi pengeluaran`}
              icon={TrendingDown}
              variant="danger"
              delay={2}
            />

            <StatCard
              title="Sisa Dana (Saldo)"
              value={formatRupiah(summary?.remaining_balance || 0)}
              subtitle="Pemasukan - Pengeluaran"
              icon={Wallet}
              variant={
                (summary?.remaining_balance || 0) > 0
                  ? 'success'
                  : (summary?.remaining_balance || 0) < 0
                  ? 'danger'
                  : 'default'
              }
              delay={3}
            />

            <StatCard
              title="Status Anggaran"
              value={summary?.budget_status || 'IMPAS'}
              subtitle="Evaluasi Keseimbangan Dana"
              icon={Scale}
              variant={
                summary?.budget_status === 'SURPLUS'
                  ? 'success'
                  : summary?.budget_status === 'DEFISIT'
                  ? 'danger'
                  : 'warning'
              }
              badge={<BudgetBadge status={summary?.budget_status} />}
              delay={4}
            />

            <StatCard
              title="Total Transaksi"
              value={summary?.total_transactions || 0}
              subtitle="Item tercatat di database"
              icon={Receipt}
              variant="default"
              delay={5}
            />
          </div>

          {/* Budget Target & Utilization Banner */}
          {summary?.budget_target > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Realisasi Anggaran Event
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h4 className="text-base font-bold text-slate-800">
                      Pengeluaran {formatRupiah(summary?.total_expense)} dari Target {formatRupiah(summary?.budget_target)}
                    </h4>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-slate-800">
                    {summary?.budget_utilization}% Terpakai
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    summary?.budget_utilization > 100
                      ? 'bg-rose-500'
                      : summary?.budget_utilization > 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, summary?.budget_utilization || 0)}%` }}
                />
              </div>
            </motion.div>
          )}

          {/* Charts Row 1: Trend Line Chart & Expense Composition Pie */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Line Chart: Cashflow Trend */}
            <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Tren Pemasukan vs Pengeluaran per Tanggal
                  </h3>
                  <p className="text-xs text-slate-400">Arus kas berdasarkan waktu pencatatan</p>
                </div>
                <div className="flex items-center gap-3 text-xs font-medium">
                  <span className="flex items-center gap-1.5 text-emerald-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Pemasukan
                  </span>
                  <span className="flex items-center gap-1.5 text-rose-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Pengeluaran
                  </span>
                </div>
              </div>

              <div className="h-64 w-full">
                {charts?.trend_chart?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts.trend_chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(val) => formatDateIndo(val)}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(val) => `Rp${(val / 1000).toLocaleString('id-ID')}k`}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          formatRupiah(val),
                          name === 'income' ? 'Pemasukan' : 'Pengeluaran'
                        ]}
                        labelFormatter={(label) => formatDateIndo(label)}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="income"
                        name="income"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#10b981' }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="expense"
                        name="expense"
                        stroke="#ef4444"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#ef4444' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Tidak ada data transaksi pada filter yang dipilih.
                  </div>
                )}
              </div>
            </div>

            {/* Pie Chart: Expenses by Category */}
            <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm flex flex-col">
              <div className="mb-2">
                <h3 className="text-sm font-bold text-slate-800">
                  Komposisi Pengeluaran
                </h3>
                <p className="text-xs text-slate-400">Persentase alokasi dana per kategori</p>
              </div>

              <div className="h-48 w-full my-auto">
                {charts?.category_pie?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.category_pie}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                      >
                        {charts.category_pie.map((entry, index) => (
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
                    Belum ada pengeluaran tercatat.
                  </div>
                )}
              </div>

              {/* Legend List */}
              <div className="space-y-1.5 mt-2 max-h-36 overflow-y-auto pr-1">
                {charts?.category_pie?.map((cat, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: cat.color || COLORS[idx % COLORS.length] }}
                      />
                      <span className="text-slate-600 truncate">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 font-medium">
                      <span className="text-slate-800 font-semibold">{cat.percentage}%</span>
                      <span className="text-slate-400 text-[11px]">({formatRupiah(cat.value)})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Recent Transactions Table & Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Transactions (2 cols) */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Transaksi Terkini</h3>
                  <p className="text-xs text-slate-400">Pencatatan keuangan terbaru yang tersimpan</p>
                </div>
                <Link
                  to="/transactions"
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 hover:underline"
                >
                  Lihat Semua
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-3">Tanggal</th>
                      <th className="px-5 py-3">Deskripsi / Pos</th>
                      <th className="px-5 py-3">Kategori</th>
                      <th className="px-5 py-3">Jenis</th>
                      <th className="px-5 py-3 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentTransactions.length > 0 ? (
                      recentTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-3 whitespace-nowrap text-slate-600 font-medium">
                            {formatDateIndo(tx.transaction_date)}
                          </td>
                          <td className="px-5 py-3">
                            <p className="font-semibold text-slate-800">{tx.title}</p>
                            <span className="text-[11px] text-slate-400">{tx.receipt_number || '-'}</span>
                          </td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                              {tx.category_name}
                            </span>
                          </td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <TransactionTypeBadge type={tx.transaction_type} />
                          </td>
                          <td
                            className={`px-5 py-3 whitespace-nowrap text-right font-bold ${
                              tx.transaction_type === 'pemasukan'
                                ? 'text-emerald-600'
                                : 'text-rose-600'
                            }`}
                          >
                            {tx.transaction_type === 'pemasukan' ? '+' : '-'} {formatRupiah(tx.subtotal)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-5 py-8 text-center text-slate-400">
                          Belum ada transaksi pada kriteria ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bar Chart: Comparison Pemasukan vs Pengeluaran */}
            <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Perbandingan Pemasukan &amp; Pengeluaran
                </h3>
                <p className="text-xs text-slate-400">Total akumulasi neraca keuangan</p>

                <div className="h-56 w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        {
                          name: 'Pemasukan',
                          total: summary?.total_income || 0,
                          fill: '#10b981'
                        },
                        {
                          name: 'Pengeluaran',
                          total: summary?.total_expense || 0,
                          fill: '#ef4444'
                        }
                      ]}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <YAxis
                        tickFormatter={(v) => `Rp${(v / 1000).toLocaleString('id-ID')}k`}
                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val) => formatRupiah(val)}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px'
                        }}
                      />
                      <Bar dataKey="total" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Status summary box */}
              <div
                className={`p-3.5 rounded-xl border mt-4 text-xs ${
                  summary?.budget_status === 'SURPLUS'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                    : summary?.budget_status === 'DEFISIT'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                    : 'bg-amber-50/70 border-amber-200 text-amber-800'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Hasil Perhitungan:</span>
                  <span>{summary?.budget_status}</span>
                </div>
                <p className="mt-1 text-[11px] opacity-90 leading-relaxed">
                  {summary?.budget_status === 'SURPLUS'
                    ? `Pemasukan melampaui pengeluaran dengan sisa kas sebesar ${formatRupiah(summary?.remaining_balance)}.`
                    : summary?.budget_status === 'DEFISIT'
                    ? `Pengeluaran melebihi pemasukan sebesar ${formatRupiah(Math.abs(summary?.remaining_balance))}. Diperlukan alokasi dana tambahan.`
                    : 'Pemasukan dan pengeluaran seimbang (impas).'}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
