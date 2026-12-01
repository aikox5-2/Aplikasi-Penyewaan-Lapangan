import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Camera } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();

  const [formData, setFormData] = useState({
    nama: '',
    username: '',
    no_hp: '',
    email: '',
    alamat: '',
    bio: '',
    foto: '',
  });
  const [fotoFile, setFotoFile] = useState(null);
  const [removeFoto, setRemoveFoto] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        nama: user.nama || '',
        username: user.username || '',
        no_hp: user.no_hp || '',
        email: user.email || '',
        alamat: user.alamat || '',
        bio: user.bio || '',
        foto: user.foto || '',
      });
      setFotoFile(null);
      setRemoveFoto(false);
    }
  }, [user]);

  const getFotoSrc = (foto) => {
    if (!foto) return '';
    if (foto.startsWith('data:') || foto.startsWith('http')) return foto;
    return foto.startsWith('/uploads') ? `http://localhost:5000${foto}` : `http://localhost:5000/uploads/profile/${foto}`;
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 5 MB');
      return;
    }

    setFotoFile(file);
    setRemoveFoto(false);
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, foto: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      toast.error('Nama lengkap wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('nama', formData.nama.trim());
      payload.append('no_hp', formData.no_hp || '');
      payload.append('email', formData.email || '');
      payload.append('alamat', formData.alamat || '');
      payload.append('bio', formData.bio || '');
      if (fotoFile) {
        payload.append('foto', fotoFile);
      } else if (removeFoto) {
        payload.append('remove_foto', '1');
      }

      await updateUserProfile(payload);
      toast.success('Profil & foto berhasil disimpan ke server!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-stone-300/80">
        <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500">Pengaturan Akun</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#181816] mt-1">
          Profil Pengguna
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Kelola informasi pribadi dan foto profil akun Bemberno Anda
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Photo & Role Card */}
        <div className="lg:col-span-4 bg-white border border-stone-300/80 p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
          <div className="relative w-32 h-32 bg-[#F6F5F1] border border-stone-300 overflow-hidden flex items-center justify-center">
            {formData.foto ? (
              <img src={getFotoSrc(formData.foto)} alt={formData.nama} className="w-full h-full object-cover" />
            ) : (
              <span className="font-serif text-4xl text-stone-400">
                {(formData.nama || 'U').charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div className="space-y-1">
            <h2 className="font-serif text-2xl text-[#181816]">{formData.nama || 'Pengguna'}</h2>
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">
              {user?.role || 'Anggota'} · @{formData.username}
            </p>
          </div>

          <label className="w-full py-2.5 px-4 border border-stone-300 hover:border-[#181816] text-xs uppercase tracking-[0.14em] text-[#181816] transition-colors cursor-pointer inline-flex items-center justify-center gap-2">
            <Camera className="w-3.5 h-3.5" />
            <span>Unggah Foto Profil</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          </label>

          {formData.foto && (
            <button
              type="button"
              onClick={() => {
                setFormData((prev) => ({ ...prev, foto: '' }));
                setFotoFile(null);
                setRemoveFoto(true);
              }}
              className="text-xs text-rose-600 hover:underline cursor-pointer"
            >
              Hapus Foto
            </button>
          )}
        </div>

        {/* Right: Complete Information Form */}
        <div className="lg:col-span-8 bg-white border border-stone-300/80 p-6 sm:p-8 space-y-5">
          <h3 className="font-serif text-2xl text-[#181816] pb-3 border-b border-stone-200">
            Informasi Lengkap
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                Nama Lengkap *
              </label>
              <input
                type="text"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                Username
              </label>
              <input
                type="text"
                value={formData.username}
                disabled
                className="w-full px-3.5 py-2.5 text-xs border border-stone-200 bg-[#F6F5F1] text-stone-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                No. WhatsApp / Handphone
              </label>
              <input
                type="tel"
                value={formData.no_hp}
                onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                placeholder="081234567890"
                className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
              Alamat Lengkap
            </label>
            <input
              type="text"
              value={formData.alamat}
              onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
              placeholder="Contoh: Jl. Soekarno Hatta No. 10, Malang"
              className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
              Bio / Catatan Singkat
            </label>
            <textarea
              rows={3}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Olahraga favorit, klub, atau catatan tambahan..."
              className="w-full px-3.5 py-2.5 text-xs border border-stone-300 focus:outline-none focus:border-[#181816] resize-none"
            />
          </div>

          <div className="pt-3 border-t border-stone-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
