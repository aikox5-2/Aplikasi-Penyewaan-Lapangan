import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('lapangan_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('lapangan_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('lapangan_token');
      if (storedToken) {
        try {
          const res = await api.get('/auth/me');
          if (res.data?.success) {
            setUser(res.data.data.user);
            localStorage.setItem('lapangan_user', JSON.stringify(res.data.data.user));
          }
        } catch (err) {
          localStorage.removeItem('lapangan_token');
          localStorage.removeItem('lapangan_user');
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (username, password) => {
    try {
      const res = await api.post('/auth/login', { username, password });
      if (res.data?.success) {
        const { token: receivedToken, user: receivedUser } = res.data.data;
        setToken(receivedToken);
        setUser(receivedUser);
        localStorage.setItem('lapangan_token', receivedToken);
        localStorage.setItem('lapangan_user', JSON.stringify(receivedUser));
        toast.success(`Selamat datang, ${receivedUser.nama}!`);
        return { success: true, role: receivedUser.role };
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Login gagal. Periksa username dan password.';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const register = async (formData) => {
    try {
      const res = await api.post('/auth/register', formData);
      if (res.data?.success) {
        const { token: receivedToken, user: receivedUser } = res.data.data || {};
        if (receivedToken && receivedUser) {
          setToken(receivedToken);
          setUser(receivedUser);
          localStorage.setItem('lapangan_token', receivedToken);
          localStorage.setItem('lapangan_user', JSON.stringify(receivedUser));
        }
        return { success: true };
      }
      return { success: false, message: res.data?.message || 'Registrasi gagal' };
    } catch (error) {
      const msg = error.response?.data?.message || 'Registrasi gagal.';
      throw error;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // ignore error on logout
    } finally {
      localStorage.removeItem('lapangan_token');
      localStorage.removeItem('lapangan_user');
      setToken(null);
      setUser(null);
      toast.success('Anda telah keluar.');
    }
  };

  const updateUserProfile = async (formDataPayload) => {
    if (!user) return;
    const res = await api.put('/auth/profile', formDataPayload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    if (res.data?.success && res.data.data?.user) {
      const updatedUser = res.data.data.user;
      setUser(updatedUser);
      localStorage.setItem('lapangan_user', JSON.stringify(updatedUser));
      return updatedUser;
    }
    throw new Error(res.data?.message || 'Gagal memperbarui profil');
  };

  const isPenyewa = user?.role === 'penyewa';
  const isPetugas = user?.role === 'petugas';
  const isAdmin = user?.role === 'admin';

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    isPenyewa,
    isPetugas,
    isAdmin,
    login,
    register,
    logout,
    updateUserProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
