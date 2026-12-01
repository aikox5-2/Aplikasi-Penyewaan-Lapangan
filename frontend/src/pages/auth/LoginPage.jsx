import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';

const LoginPage = () => {
  const { login, isAuthenticated, user } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'petugas') navigate('/petugas/dashboard', { replace: true });
      else navigate('/penyewa/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      username: 'penyewa1',
      password: 'penyewa123',
    },
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    const result = await login(data.username, data.password);
    setIsSubmitting(false);
    if (result?.success) {
      if (result.role === 'admin') navigate('/admin/dashboard');
      else if (result.role === 'petugas') navigate('/petugas/dashboard');
      else navigate('/penyewa/dashboard');
    }
  };

  const setDemoAccount = (u, p) => {
    setValue('username', u);
    setValue('password', p);
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] grid grid-cols-1 lg:grid-cols-12 font-sans">
      {/* Left Visual Panel */}
      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden bg-[#111110]">
        <img
          src="/hero-sports.jpg"
          alt="Arena Bemberno"
          className="w-full h-full object-cover opacity-80"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src =
              'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&q=85';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/75">
            Akses Anggota
          </p>
          <h2 className="font-serif text-4xl font-normal leading-tight">
            Kelola jadwal bermain dan reservasi Anda dengan tenang.
          </h2>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2">
            <Link
              to="/"
              className="inline-block text-[11px] uppercase tracking-[0.22em] text-stone-500 hover:text-[#181816] transition-colors"
            >
              &larr; Bemberno
            </Link>
            <h1 className="font-serif text-4xl font-normal text-[#181816]">
              Masuk ke Akun
            </h1>
            <p className="text-xs text-stone-500">
              Gunakan akun terdaftar sesuai peran Anda di sistem.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-2">
                Username
              </label>
              <input
                type="text"
                placeholder="Masukkan username"
                className={`w-full px-4 py-3 bg-white border text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors ${
                  errors.username ? 'border-rose-400' : 'border-stone-300/80'
                }`}
                {...register('username', { required: 'Username wajib diisi' })}
              />
              {errors.username && (
                <p className="text-[11px] text-rose-600 mt-1.5">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-stone-600 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`w-full px-4 pr-11 py-3 bg-white border text-xs text-[#181816] placeholder:text-stone-400 focus:outline-none focus:border-[#181816] transition-colors ${
                    errors.password ? 'border-rose-400' : 'border-stone-300/80'
                  }`}
                  {...register('password', { required: 'Password wajib diisi' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-[#181816] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-600 mt-1.5">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-[#181816] hover:bg-stone-800 text-white text-xs uppercase tracking-[0.2em] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Memverifikasi...' : 'Masuk Sekarang'}
            </button>
          </form>


          <p className="text-xs text-stone-500 pt-2 text-center">
            Belum memiliki akun?{' '}
            <Link
              to="/register"
              className="text-[#181816] font-medium border-b border-[#181816]/40 hover:border-[#181816] pb-0.5 px-1"
            >
              Daftar sebagai Penyewa
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
