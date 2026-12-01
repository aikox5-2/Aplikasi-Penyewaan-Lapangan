import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    nama: '',
    username: '',
    no_hp: '',
    password: '',
    konfirmasiPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama || !formData.username || !formData.password || !formData.no_hp) {
      setError('Semua field wajib diisi');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }

    if (formData.password !== formData.konfirmasiPassword) {
      setError('Konfirmasi password tidak cocok');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await register({
        nama: formData.nama,
        username: formData.username,
        password: formData.password,
        konfirmasi_password: formData.konfirmasiPassword,
        no_hp: formData.no_hp,
      });
      toast.success('Pendaftaran berhasil! Selamat datang.');
      navigate('/penyewa/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal mendaftar. Silakan coba username lain.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] grid grid-cols-1 lg:grid-cols-12 font-sans">
      {/* Left Visual Panel */}
      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden bg-[#111110]">
        <img
          src="/futsal-arena.jpg"
          alt="Arena Olahraga Bemberno"
          className="w-full h-full object-cover opacity-80"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src =
              'https://images.unsplash.com/photo-1518604666860-9ed391f76460?w=1200&q=85';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/75">
            Keanggotaan Penyewa
          </p>
          <h2 className="font-serif text-4xl font-normal leading-tight">
            Mulai reservasi arena pilihan Anda secara instan.
          </h2>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-2">
            <Link
              to="/"
              className="inline-block text-[11px] uppercase tracking-[0.22em] text-stone-500 hover:text-[#181816] transition-colors"
            >
              &larr; Bemberno
            </Link>
            <h1 className="font-serif text-4xl font-normal text-[#181816]">
              Daftar Akun Penyewa
            </h1>
            <p className="text-xs text-stone-500">
              Lengkapi data diri untuk mengakses pemesanan lapangan real-time.
            </p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                name="nama"
                value={formData.nama}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-stone-300/80 text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-white border border-stone-300/80 text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                  No. WhatsApp
                </label>
                <input
                  type="tel"
                  name="no_hp"
                  value={formData.no_hp}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-white border border-stone-300/80 text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-4 pr-11 py-2.5 bg-white border border-stone-300/80 text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#181816] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-1.5">
                Konfirmasi Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="konfirmasiPassword"
                value={formData.konfirmasiPassword}
                onChange={handleChange}
                placeholder="Ulangi password"
                className="w-full px-4 py-2.5 bg-white border border-stone-300/80 text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] transition-colors flex items-center justify-center disabled:opacity-60 cursor-pointer mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Daftar Akun'
              )}
            </button>
          </form>

          <p className="text-xs text-stone-500 pt-3 border-t border-stone-300/80 text-center">
            Sudah memiliki akun?{' '}
            <Link
              to="/login"
              className="text-[#181816] font-medium border-b border-[#181816]/40 hover:border-[#181816] pb-0.5 px-1"
            >
              Masuk Sekarang
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
