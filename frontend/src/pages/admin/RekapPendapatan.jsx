import React, { useState, useEffect } from 'react';
import api, { laporanService } from '../../services/api';
import { formatRupiah, formatDateIndonesia, formatTimeShort } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import {
  BarChart3,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  DollarSign,
  FileSpreadsheet
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminRekapPendapatan() {
  const [data, setData] = useState({
    summary: {
      total_pendapatan: 0,
      total_transaksi: 0,
      total_jam: 0
    },
    bookings: []
  });
  const [loading, setLoading] = useState(true);

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchLaporan();
  }, []);

  const fetchLaporan = async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const res = await laporanService.getPendapatan(params);
      if (res.data?.data) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching revenue report:', err);
      toast.error('Gagal mengambil data rekap pendapatan');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const res = await api.get('/laporan/export', {
        params,
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rekap-pendapatan-${startDate || 'semua'}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('File laporan CSV berhasil diunduh!');
    } catch (err) {
      console.error('Export CSV error:', err);
      toast.error(err.response?.data?.message || 'Gagal mengekspor laporan CSV');
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchLaporan();
  };

  const handleResetFilter = () => {
    setStartDate('');
    setEndDate('');
    setTimeout(() => {
      laporanService.getPendapatan({}).then((res) => {
        if (res.data?.data) setData(res.data.data);
      });
    }, 50);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Laporan Keuangan</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Rekap Pendapatan
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Laporan omset dari booking lapangan berstatus dikonfirmasi dan selesai
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Omset Pendapatan
          </span>
          <p className="font-serif text-3xl text-[#181816] mt-2">
            {formatRupiah(data.summary?.total_pendapatan || 0)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Hanya booking terverifikasi</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Transaksi
          </span>
          <p className="font-serif text-3xl text-[#181816] mt-2">
            {data.summary?.total_transaksi || 0} booking
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Jumlah penyewaan lunas</p>
        </div>

        <div className="bg-white p-6 border border-stone-300/80">
          <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500 block">
            Total Jam Bermain
          </span>
          <p className="font-serif text-3xl text-[#181816] mt-2">
            {data.summary?.total_jam || 0} jam
          </p>
          <p className="text-[11px] text-stone-400 mt-1">Akumulasi durasi sewa</p>
        </div>
      </div>

      {/* Filter Range */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-white p-4 border border-stone-300/80 flex flex-wrap items-center gap-3"
      >
        <span className="text-[11px] uppercase tracking-[0.16em] text-stone-500">Filter Periode:</span>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
          />
          <span className="text-xs text-stone-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816]"
          />
        </div>

        <button
          type="submit"
          className="px-5 py-2 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.14em] cursor-pointer"
        >
          Terapkan
        </button>

        {(startDate || endDate) && (
          <button
            type="button"
            onClick={handleResetFilter}
            className="text-xs text-rose-600 hover:underline px-2 cursor-pointer"
          >
            Reset
          </button>
        )}
      </form>

      {/* Transactions Table */}
      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !data.bookings || data.bookings.length === 0 ? (
          <EmptyState
            title="Belum Ada Pendapatan pada Periode Ini"
            description="Tidak ada transaksi sewa lapangan yang lunas pada rentang tanggal yang dipilih."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.16em] text-stone-500 bg-[#F6F5F1]/60 whitespace-nowrap">
                  <th className="py-3.5 px-4 font-medium">Kode Booking</th>
                  <th className="py-3.5 px-4 font-medium">Penyewa</th>
                  <th className="py-3.5 px-4 font-medium">Lapangan</th>
                  <th className="py-3.5 px-4 font-medium">Tanggal Main</th>
                  <th className="py-3.5 px-4 font-medium">Jam &amp; Durasi</th>
                  <th className="py-3.5 px-4 text-right font-medium">Biaya Sewa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {data.bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F6F5F1]/50 transition-colors whitespace-nowrap">
                    <td className="py-3.5 px-4 font-mono text-xs text-[#181816]">
                      {b.kode_booking || `#${b.id}`}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#181816]">
                      {b.nama_penyewa || b.user_nama}
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">{b.nama_lapangan}</td>
                    <td className="py-3.5 px-4 text-stone-600 text-xs">
                      {formatDateIndonesia(b.tanggal)}
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 text-xs">
                      {formatTimeShort(b.jam_mulai)} – {formatTimeShort(b.jam_selesai)} ({b.durasi_jam} jam)
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#181816]">
                      {formatRupiah(b.total_biaya)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#F6F5F1] font-medium text-[#181816] border-t border-stone-300">
                  <td colSpan="5" className="py-4 px-5 text-right uppercase text-[11px] tracking-[0.16em] text-stone-600">
                    Total Akumulasi:
                  </td>
                  <td className="py-4 px-5 text-right font-serif text-xl text-[#181816]">
                    {formatRupiah(data.summary?.total_pendapatan || 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
