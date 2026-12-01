import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lapangan_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/register');
      if (!isLoginRequest) {
        localStorage.removeItem('lapangan_token');
        localStorage.removeItem('lapangan_user');
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me')
};

export const jenisLapanganService = {
  getAll: () => api.get('/jenis-lapangan'),
  getById: (id) => api.get(`/jenis-lapangan/${id}`),
  create: (data) => api.post('/jenis-lapangan', data),
  update: (id, data) => api.put(`/jenis-lapangan/${id}`, data),
  delete: (id) => api.delete(`/jenis-lapangan/${id}`)
};

export const lapanganService = {
  getAllLapangan: (params) => api.get('/lapangan', { params }),
  getLapanganById: (id) => api.get(`/lapangan/${id}`),
  createLapangan: (formData) => api.post('/lapangan', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateLapangan: (id, formData) => api.put(`/lapangan/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteLapangan: (id) => api.delete(`/lapangan/${id}`)
};

export const tarifService = {
  getTarifByLapangan: (lapanganId) => api.get(`/tarif/lapangan/${lapanganId}`),
  upsertTarif: (data) => api.post('/tarif', data),
  hitungTarif: (data) => api.post('/tarif/hitung', data)
};

export const bookingService = {
  getAllBookings: (params) => api.get('/booking', { params }),
  getMyBookings: () => api.get('/booking/riwayat/saya'),
  getBookingById: (id) => api.get(`/booking/${id}`),
  getJadwalByLapangan: (lapanganId, tanggal) => api.get(`/booking/jadwal/${lapanganId}`, { params: { tanggal } }),
  createBooking: (data) => api.post('/booking', data),
  updateBookingStatus: (id, status) => {
    const actionMap = {
      dikonfirmasi: 'konfirmasi',
      selesai: 'selesai',
      dibatalkan: 'batal'
    };
    const endpoint = actionMap[status] || status;
    return api.patch(`/booking/${id}/${endpoint}`);
  },
  cancelBooking: (id) => api.patch(`/booking/${id}/batal`)
};

export const statsService = {
  getDashboard: () => api.get('/stats/dashboard')
};

export const laporanService = {
  getPendapatan: (params) => api.get('/laporan/pendapatan', { params })
};

export const userService = {
  getUsers: (params) => api.get('/users', { params }),
  getUserById: (id) => api.get(`/users/${id}`),
  createUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`)
};

export const auditLogService = {
  getLogs: (params) => api.get('/audit-log', { params })
};

export const voucherService = {
  getAll: () => api.get('/voucher'),
  cek: (data) => api.post('/voucher/cek', data),
  create: (data) => api.post('/voucher', data),
  update: (id, data) => api.put(`/voucher/${id}`, data),
  delete: (id) => api.delete(`/voucher/${id}`)
};

export default api;
