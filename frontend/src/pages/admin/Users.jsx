import React, { useState, useEffect } from 'react';
import { userService } from '../../services/api';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import {
  Users,
  UserPlus,
  ShieldCheck,
  UserCheck,
  Edit2,
  Trash2,
  X,
  Search,
  Lock
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    nama: '',
    username: '',
    password: '',
    role: 'penyewa',
    no_hp: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, [filterRole]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterRole !== 'all') params.role = filterRole;
      const res = await userService.getUsers(params);
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setUsersList(list);
    } catch (err) {
      console.error('Error fetching users:', err);
      toast.error('Gagal mengambil data user');
      setUsersList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        nama: item.nama,
        username: item.username,
        password: '',
        role: item.role,
        no_hp: item.no_hp || ''
      });
    } else {
      setEditingItem(null);
      setFormData({
        nama: '',
        username: '',
        password: '',
        role: 'penyewa',
        no_hp: ''
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingItem) {
        const payload = {
          nama: formData.nama,
          username: formData.username,
          role: formData.role,
          no_hp: formData.no_hp
        };
        if (formData.password) {
          payload.password = formData.password;
        }
        await userService.updateUser(editingItem.id, payload);
        toast.success('Pengguna berhasil diperbarui');
      } else {
        await userService.createUser(formData);
        toast.success('Pengguna baru berhasil ditambahkan');
      }

      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menyimpan user';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, nama) => {
    setConfirmDelete({ id, nama });
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await userService.deleteUser(confirmDelete.id);
      toast.success('User berhasil dihapus');
      setConfirmDelete(null);
      fetchUsers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menghapus user';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const safeUsers = Array.isArray(usersList) ? usersList : [];
  const filteredUsers = safeUsers.filter((u) => {
    const q = (searchQuery || '').toLowerCase();
    return (
      (u.nama || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.no_hp || '').includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-stone-300/80">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Hak Akses</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
            Manajemen Pengguna
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Kelola data akun penyewa, staf petugas lapangan, dan akun administrator
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 bg-[#181816] hover:bg-stone-800 text-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 border border-stone-300/80 flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, username, atau no HP..."
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
          />
        </div>

        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] text-[#181816] w-full md:w-auto cursor-pointer bg-white"
        >
          <option value="all">Semua Role</option>
          <option value="penyewa">Penyewa</option>
          <option value="petugas">Petugas</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-stone-300/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-6 h-6 border-2 border-[#181816] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            title="Tidak Ada Pengguna"
            description="Tidak ada pengguna yang cocok dengan kriteria pencarian."
            actionText="Tambah Pengguna"
            onAction={() => handleOpenModal()}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[10px] uppercase tracking-[0.18em] text-stone-500 bg-[#F6F5F1]/60">
                  <th className="py-3.5 px-5 font-medium">Nama Lengkap</th>
                  <th className="py-3.5 px-5 font-medium">Username</th>
                  <th className="py-3.5 px-5 font-medium">No. HP</th>
                  <th className="py-3.5 px-5 font-medium">Role</th>
                  <th className="py-3.5 px-5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F6F5F1]/50 transition-colors">
                    <td className="py-4 px-5 font-medium text-[#181816]">{u.nama}</td>
                    <td className="py-4 px-5 font-mono text-xs text-stone-600">@{u.username}</td>
                    <td className="py-4 px-5 text-stone-600 text-xs">{u.no_hp || '-'}</td>
                    <td className="py-4 px-5">
                      <span className="inline-block px-2.5 py-0.5 text-[11px] font-medium border border-stone-300 bg-[#F6F5F1] text-[#181816] uppercase tracking-wider">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleOpenModal(u)}
                          className="text-xs text-stone-600 hover:text-[#181816] border-b border-stone-300 hover:border-[#181816] pb-0.5 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(u.id, u.nama)}
                          className="text-xs text-rose-600 hover:text-rose-800 border-b border-rose-200 hover:border-rose-600 pb-0.5 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal User Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white border border-stone-300 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="font-serif text-2xl text-[#181816]">
                {editingItem ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-stone-400 hover:text-[#181816] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Nama lengkap"
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Username *
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="Username login"
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  {editingItem ? 'Password (Kosongkan jika tidak diubah)' : 'Password *'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={editingItem ? '••••••••' : 'Minimal 6 karakter'}
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  required={!editingItem}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    No. Handphone
                  </label>
                  <input
                    type="tel"
                    value={formData.no_hp}
                    onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                    placeholder="08123456789"
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                    Role *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] bg-white"
                    required
                  >
                    <option value="penyewa">Penyewa</option>
                    <option value="petugas">Petugas</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs text-stone-600 hover:text-[#181816] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-xs uppercase tracking-[0.16em] bg-[#181816] hover:bg-stone-800 text-white cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Hapus Pengguna"
        message={`Yakin ingin menghapus user "${confirmDelete?.nama}"?`}
        confirmText="Ya, Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
