import { z } from 'zod';

export const registerSchema = z.object({
  nama: z.string().min(2, 'Nama minimal 2 karakter').max(100),
  username: z.string().min(3, 'Username minimal 3 karakter').max(50)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username hanya boleh huruf, angka, dan underscore'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  konfirmasi_password: z.string().min(6, 'Konfirmasi password minimal 6 karakter').optional(),
  no_hp: z.string().min(9, 'Nomor HP minimal 9 digit').max(15).regex(/^[0-9+]+$/, 'Format nomor HP tidak valid')
}).refine((data) => !data.konfirmasi_password || data.password === data.konfirmasi_password, {
  message: 'Konfirmasi password tidak cocok',
  path: ['konfirmasi_password']
});

export const loginSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi')
});

export const jenisLapanganSchema = z.object({
  nama: z.string().min(2, 'Nama jenis lapangan minimal 2 karakter').max(50)
});

export const lapanganSchema = z.object({
  nama: z.string().min(2, 'Nama lapangan minimal 2 karakter').max(50),
  jenis_id: z.coerce.number().int().positive('Jenis lapangan wajib dipilih'),
  jam_buka: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam buka harus HH:MM:SS atau HH:MM'),
  jam_tutup: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam tutup harus HH:MM:SS atau HH:MM'),
  jam_mulai_lampu: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam mulai lampu harus HH:MM:SS atau HH:MM').default('17:00:00'),
  status: z.enum(['aktif', 'nonaktif']).default('aktif'),
  fasilitas: z.any().optional()
});

export const tarifSchema = z.object({
  lapangan_id: z.coerce.number().int().positive('Pilih lapangan yang valid'),
  tipe_hari: z.enum(['weekday', 'weekend']),
  pakai_lampu: z.coerce.number().int().min(0).max(1),
  harga_per_jam: z.coerce.number().min(0, 'Harga per jam tidak boleh negatif')
});

export const bookingSchema = z.object({
  lapangan_id: z.coerce.number().int().positive('Lapangan wajib dipilih'),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  jam_mulai: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam mulai HH:MM'),
  jam_selesai: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam selesai HH:MM'),
  user_id: z.coerce.number().int().positive().optional(),
  catatan: z.string().max(255).optional().nullable()
});

export const userManageSchema = z.object({
  nama: z.string().min(2, 'Nama minimal 2 karakter').max(100),
  username: z.string().min(3, 'Username minimal 3 karakter').max(50),
  password: z.string().min(6, 'Password minimal 6 karakter').optional(),
  role: z.enum(['penyewa', 'petugas', 'admin']),
  no_hp: z.string().optional().nullable()
});
