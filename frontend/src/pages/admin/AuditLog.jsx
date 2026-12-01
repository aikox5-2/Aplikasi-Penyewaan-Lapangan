import React, { useState, useEffect, useCallback } from 'react';
import { auditLogService } from '../../services/api';
import EmptyState from '../../components/common/EmptyState';
import { RefreshCw, Eye, X } from 'lucide-react';
import toast from 'react-hot-toast';

const ACTION_BADGE_MAP = {
  LOGOUT: { label: 'Logout', short: 'Keluar Akun', color: 'bg-stone-100 text-stone-500 border-stone-200' },
  REGISTRASI_PENYEWA: { label: 'Registrasi Penyewa', short: 'Daftar Akun Baru', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  MEMBUAT_BOOKING: { label: 'Booking Baru', short: 'Tambah Booking', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PILIH_METODE_PEMBAYARAN: { label: 'Pilih Pembayaran', short: 'Pilih Metode Bayar', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  KONFIRMASI_PEMBAYARAN: { label: 'ACC Pembayaran', short: 'Konfirmasi Pembayaran', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  MENANDAI_BOOKING_SELESAI: { label: 'Selesai Main', short: 'Booking Selesai', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  MEMBATALKAN_BOOKING: { label: 'Batal Booking', short: 'Pembatalan Booking', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  TAMBAH_LAPANGAN: { label: 'Tambah Lapangan', short: 'Tambah Lapangan', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  EDIT_LAPANGAN: { label: 'Edit Lapangan', short: 'Ubah Data Lapangan', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  HAPUS_LAPANGAN: { label: 'Hapus Lapangan', short: 'Hapus Lapangan', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  TAMBAH_JENIS_LAPANGAN: { label: 'Tambah Jenis', short: 'Tambah Jenis Lapangan', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  EDIT_JENIS_LAPANGAN: { label: 'Edit Jenis', short: 'Ubah Jenis Lapangan', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  HAPUS_JENIS_LAPANGAN: { label: 'Hapus Jenis', short: 'Hapus Jenis Lapangan', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  SIMPAN_TARIF: { label: 'Simpan Tarif', short: 'Atur Tarif Lapangan', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  HAPUS_TARIF: { label: 'Hapus Tarif', short: 'Hapus Tarif', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  TAMBAH_USER: { label: 'Tambah User', short: 'Tambah Pengguna', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  EDIT_USER: { label: 'Edit User', short: 'Ubah Pengguna', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  HAPUS_USER: { label: 'Hapus User', short: 'Hapus Pengguna', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  TAMBAH_VOUCHER: { label: 'Tambah Voucher', short: 'Tambah Promo', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  EDIT_VOUCHER: { label: 'Edit Voucher', short: 'Ubah Promo', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  HAPUS_VOUCHER: { label: 'Hapus Voucher', short: 'Hapus Promo', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function AdminAuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await auditLogService.getLogs({ limit: 100 });
      const rawData = res.data?.data;
      const list = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.logs)
          ? rawData.logs
          : [];
      setLogs(list.filter((l) => l.aksi !== 'LOGIN'));
    } catch (err) {
      console.error('Error fetching audit logs:', err);
      if (showSpinner) toast.error('Gagal mengambil riwayat audit log');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs(true);
    const intervalId = setInterval(() => fetchLogs(false), 5000);
    return () => clearInterval(intervalId);
  }, [fetchLogs]);

  useEffect(() => {
    if (selectedLog) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedLog]);

  const getActionBadge = (aksi) => {
    return (
      ACTION_BADGE_MAP[aksi] || {
        label: (aksi || '-').replace(/_/g, ' '),
        short: (aksi || '-').replace(/_/g, ' '),
        color: 'bg-stone-100 text-stone-700 border-stone-200',
      }
    );
  };

  const formatWaktu = (waktu) => {
    if (!waktu) return '-';
    return new Date(waktu).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">
            Keamanan &amp; Transparansi
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Audit Log Aktivitas
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Catatan otomatis seluruh aktivitas CRUD, booking, dan konfirmasi pembayaran
          </p>
        </div>

      </div>

      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            title="Belum Ada Riwayat Aktivitas"
            description="Audit log masih kosong. Seluruh aksi CRUD, pemesanan, konfirmasi, dan aktivitas sistem akan otomatis tercatat di sini."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500 bg-[#F6F5F1]/60">
                  <th className="py-3.5 px-5 w-16 font-medium">ID</th>
                  <th className="py-3.5 px-5 font-medium">Waktu</th>
                  <th className="py-3.5 px-5 font-medium">Pengguna (Aktor)</th>
                  <th className="py-3.5 px-5 font-medium">Aksi Dilakukan</th>
                  <th className="py-3.5 px-5 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {logs.map((log) => {
                  const badge = getActionBadge(log.aksi);
                  return (
                    <tr key={log.id} className="hover:bg-[#F6F5F1]/50 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs text-stone-400">#{log.id}</td>
                      <td className="py-3.5 px-5 text-stone-600 text-xs whitespace-nowrap">
                        {formatWaktu(log.waktu)}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <p className="font-medium text-[#181816]">{log.user_nama || 'Sistem'}</p>
                        <p className="text-[10px] text-stone-400 uppercase tracking-wider">
                          {log.user_role || '-'}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-[11px] font-medium border ${badge.color}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-stone-600">{badge.short}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            title="Lihat detail aktivitas"
                            className="p-1.5 border border-stone-300 text-stone-600 hover:text-[#181816] hover:border-[#181816] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail Audit Log */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white border border-stone-300 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">
                  Audit Log #{selectedLog.id}
                </p>
                <h3 className="font-serif text-2xl text-[#181816] mt-0.5">Detail Aktivitas</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Tutup detail"
                className="p-1 text-stone-500 hover:text-[#181816] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between gap-4 py-2 border-b border-stone-100">
                <span className="text-stone-500">Nama Akun</span>
                <span className="font-medium text-[#181816] text-right">
                  {selectedLog.user_nama || 'Sistem'}{' '}
                  <span className="text-stone-400 uppercase text-[10px]">
                    ({selectedLog.user_role || '-'})
                  </span>
                </span>
              </div>

              <div className="flex justify-between gap-4 py-2 border-b border-stone-100">
                <span className="text-stone-500">Waktu</span>
                <span className="font-mono text-[#181816] text-right">
                  {formatWaktu(selectedLog.waktu)}
                </span>
              </div>

              <div className="flex justify-between items-center gap-4 py-2 border-b border-stone-100">
                <span className="text-stone-500">Jenis Aksi</span>
                <span
                  className={`px-2.5 py-0.5 text-[11px] font-medium border ${
                    getActionBadge(selectedLog.aksi).color
                  }`}
                >
                  {getActionBadge(selectedLog.aksi).label}
                </span>
              </div>

              <div className="flex justify-between gap-4 py-2 border-b border-stone-100">
                <span className="text-stone-500">Perubahan</span>
                <span className="font-medium text-[#181816] text-right">
                  {getActionBadge(selectedLog.aksi).short}
                </span>
              </div>

              {(selectedLog.kode_booking || selectedLog.booking_id) && (
                <div className="flex justify-between gap-4 py-2 border-b border-stone-100">
                  <span className="text-stone-500">Kode Transaksi</span>
                  <span className="font-mono font-medium text-[#181816] text-right">
                    {selectedLog.kode_booking || `#${selectedLog.booking_id}`}
                  </span>
                </div>
              )}

              {selectedLog.nama_lapangan && (
                <div className="flex justify-between gap-4 py-2 border-b border-stone-100">
                  <span className="text-stone-500">Lapangan</span>
                  <span className="font-medium text-[#181816] text-right">
                    {selectedLog.nama_lapangan}
                  </span>
                </div>
              )}

              <div className="pt-1 space-y-1.5">
                <span className="text-stone-500 block">Keterangan</span>
                <div className="p-3 bg-[#F6F5F1] border border-stone-200 text-[#181816] leading-relaxed">
                  {selectedLog.keterangan || '-'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
