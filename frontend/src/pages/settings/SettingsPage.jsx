import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Settings,
  Database,
  ShieldCheck,
  Server,
  User,
  CheckCircle2,
  HardDrive,
  KeyRound,
  FileCode
} from 'lucide-react';

const SettingsPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="pb-2 border-b border-slate-200/80">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Pengaturan &amp; Status Sistem
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Informasi lingkungan aplikasi, spesifikasi basis data MySQL XAMPP, dan profil akun pengguna.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* User Account Card */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm uppercase">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{user?.name}</h3>
              <p className="text-xs text-slate-400">@{user?.username} • {user?.email}</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-400">Tingkat Hak Akses:</span>
              <span className="font-bold text-slate-800 uppercase px-2 py-0.5 bg-slate-100 rounded text-[11px]">
                {user?.role_display_name || user?.role}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-400">Status Keaktifan:</span>
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktif &amp; Terverifikasi
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-400">Enkripsi Sesi:</span>
              <span className="font-mono text-slate-600 text-[11px]">JSON Web Token (JWT)</span>
            </div>
          </div>
        </div>

        {/* Database & Stack Infrastructure Card */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Database Engine</h3>
              <p className="text-xs text-slate-400">Koneksi Lokal XAMPP / MariaDB</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-400">Database Name:</span>
              <span className="font-mono font-bold text-slate-800">event_budget_management</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-400">Host &amp; Port:</span>
              <span className="font-mono text-slate-800">localhost:3306</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-400">Storage Engine:</span>
              <span className="font-bold text-slate-800">InnoDB (ACID Compliant)</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-400">Charset &amp; Collate:</span>
              <span className="font-mono text-slate-800">utf8mb4_unicode_ci</span>
            </div>
          </div>
        </div>
      </div>

      {/* Role Capabilities Reference Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Matriks Hak Akses Peran Pengguna</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Fitur / Modul</th>
                <th className="px-4 py-2.5 text-center">Administrator</th>
                <th className="px-4 py-2.5 text-center">Bendahara</th>
                <th className="px-4 py-2.5 text-center">Panitia Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Dashboard &amp; Ringkasan Keuangan</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-blue-600 font-medium">✓ Lihat</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Manajemen Event (Tambah/Edit/Hapus)</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Tambah/Edit</td>
                <td className="px-4 py-2 text-center text-blue-600 font-medium">✓ Lihat</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Manajemen Transaksi &amp; Upload Bukti</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-blue-600 font-medium">✓ Lihat</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Kategori Anggaran</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Tambah/Edit</td>
                <td className="px-4 py-2 text-center text-slate-300">-</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Analisis Keuangan &amp; Grafik Neraca</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-blue-600 font-medium">✓ Lihat</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Laporan Resmi (LPJ &amp; Ekspor CSV)</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Penuh</td>
                <td className="px-4 py-2 text-center text-blue-600 font-medium">✓ Lihat/Cetak</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-800">Manajemen Pengguna (User Management)</td>
                <td className="px-4 py-2 text-center text-emerald-600 font-bold">✓ Khusus Admin</td>
                <td className="px-4 py-2 text-center text-slate-300">-</td>
                <td className="px-4 py-2 text-center text-slate-300">-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
