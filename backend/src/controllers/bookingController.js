import pool from '../config/database.js';
import { bookingSchema } from '../validators/schemas.js';
import { createBookingService } from '../services/bookingService.js';
import { hitungBiayaSewa } from '../services/tarifService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';
import { computeVoucherDiscount } from './voucherController.js';

export const createBooking = async (req, res, next) => {
  try {
    const validated = bookingSchema.parse(req.body);

    let targetUserId = req.user.id;
    if (['admin', 'petugas'].includes(req.user.role) && validated.user_id) {
      targetUserId = validated.user_id;
    }

    const booking = await createBookingService({
      userId: targetUserId,
      lapanganId: validated.lapangan_id,
      tanggal: validated.tanggal,
      jamMulai: validated.jam_mulai,
      jamSelesai: validated.jam_selesai,
      creatorId: req.user.id,
      catatan: validated.catatan || null
    });

    return successResponse(res, booking, 'Pemesanan lapangan berhasil dibuat!', 201);
  } catch (error) {
    next(error);
  }
};

export const getJadwalLapangan = async (req, res, next) => {
  try {
    if (req.user?.role === 'admin') {
      return errorResponse(res, 'Admin tidak memiliki akses untuk melihat jadwal dan slot kosong.', 403);
    }
    const { lapanganId } = req.params;
    const { tanggal } = req.query;

    const tglTarget = tanggal || new Date().toISOString().split('T')[0];

    const [lapanganRows] = await pool.query(
      `SELECT l.*, j.nama as jenis_nama 
       FROM lapangan l 
       JOIN jenis_lapangan j ON l.jenis_id = j.id 
       WHERE l.id = ?`,
      [lapanganId]
    );

    if (lapanganRows.length === 0) {
      return errorResponse(res, 'Lapangan tidak ditemukan', 404);
    }

    const lapangan = lapanganRows[0];

    // Ambil booking aktif pada tanggal tersebut
    const [bookings] = await pool.query(
      `SELECT id, kode_booking, jam_mulai, jam_selesai, status, user_id
       FROM booking 
       WHERE lapangan_id = ? 
         AND tanggal = ? 
         AND status IN ('menunggu_pembayaran', 'dikonfirmasi')`,
      [lapanganId, tglTarget]
    );

    // Ambil tarif hari ini
    const d = new Date(tglTarget);
    const isWeekend = (d.getDay() === 0 || d.getDay() === 6);
    const tipeHari = isWeekend ? 'weekend' : 'weekday';

    const [tarifRows] = await pool.query(
      'SELECT * FROM tarif WHERE lapangan_id = ? AND tipe_hari = ?',
      [lapanganId, tipeHari]
    );

    const tarifSiang = tarifRows.find(t => t.pakai_lampu === 0);
    const tarifMalam = tarifRows.find(t => t.pakai_lampu === 1);

    const parseHour = (timeStr) => parseInt(timeStr.split(':')[0], 10);
    const jamBuka = parseHour(lapangan.jam_buka);
    const jamTutup = parseHour(lapangan.jam_tutup);
    const jamMulaiLampu = parseHour(lapangan.jam_mulai_lampu || '17:00:00');

    // Susun slot per 1 jam
    const slots = [];
    for (let h = jamBuka; h < jamTutup; h++) {
      const jamMulaiSlot = `${String(h).padStart(2, '0')}:00`;
      const jamSelesaiSlot = `${String(h + 1).padStart(2, '0')}:00`;
      const isMalam = (h >= jamMulaiLampu);
      const tarifBerlaku = isMalam ? tarifMalam : tarifSiang;

      // Cek apakah slot ini terisi oleh booking aktif
      const bookingTerisi = bookings.find(b => {
        const bStart = parseHour(b.jam_mulai);
        const bEnd = parseHour(b.jam_selesai);
        return h >= bStart && h < bEnd;
      });

      let statusSlot = 'tersedia';
      if (lapangan.status !== 'aktif') {
        statusSlot = 'tutup';
      } else if (bookingTerisi) {
        statusSlot = 'terisi';
      } else if (!tarifBerlaku) {
        statusSlot = 'tarif_belum_diatur';
      }

      slots.push({
        jam_mulai: jamMulaiSlot,
        jam_selesai: jamSelesaiSlot,
        jam_label: `${jamMulaiSlot} - ${jamSelesaiSlot}`,
        is_malam: isMalam,
        harga_per_jam: tarifBerlaku ? parseFloat(tarifBerlaku.harga_per_jam) : null,
        status: statusSlot,
        booking_id: bookingTerisi ? bookingTerisi.id : null,
        kode_booking: bookingTerisi ? bookingTerisi.kode_booking : null
      });
    }

    return successResponse(res, {
      lapangan,
      tanggal: tglTarget,
      tipe_hari: tipeHari,
      tarif_tersedia: tarifRows.length > 0,
      tarif: tarifRows,
      slots
    }, 'Jadwal ketersediaan lapangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getBookings = async (req, res, next) => {
  try {
    const { status, lapangan_id, tanggal, search, page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('b.status = ?');
      params.push(status);
    }

    if (lapangan_id) {
      conditions.push('b.lapangan_id = ?');
      params.push(lapangan_id);
    }

    if (tanggal) {
      conditions.push('b.tanggal = ?');
      params.push(tanggal);
    }

    if (search) {
      conditions.push('(b.kode_booking LIKE ? OR u.nama LIKE ? OR u.no_hp LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total 
       FROM booking b 
       JOIN users u ON b.user_id = u.id 
       JOIN lapangan l ON b.lapangan_id = l.id 
       ${whereClause}`,
      params
    );
    const totalRecords = countRows[0].total;

    const query = `
      SELECT 
        b.*,
        u.nama as penyewa_nama,
        u.nama as nama_penyewa,
        u.nama as user_nama,
        u.username as penyewa_username,
        u.no_hp as penyewa_nohp,
        u.no_hp as no_hp,
        l.nama as lapangan_nama,
        l.nama as nama_lapangan,
        j.nama as jenis_nama,
        j.nama as nama_jenis
      FROM booking b
      JOIN users u ON b.user_id = u.id
      JOIN lapangan l ON b.lapangan_id = l.id
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      ${whereClause}
      ORDER BY b.id DESC
    `;

    const [rows] = await pool.query(query, params);

    return successResponse(res, rows, 'Daftar booking berhasil dimuat');
  } catch (error) {
    next(error);
  }
};

export const getRiwayatSaya = async (req, res, next) => {
  try {
    const query = `
      SELECT 
        b.*,
        l.nama as lapangan_nama,
        l.gambar as lapangan_gambar,
        j.nama as jenis_nama
      FROM booking b
      JOIN lapangan l ON b.lapangan_id = l.id
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `;

    const [rows] = await pool.query(query, [req.user.id]);
    return successResponse(res, rows, 'Riwayat booking Anda berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT 
        b.*,
        u.nama as penyewa_nama,
        u.username as penyewa_username,
        u.no_hp as penyewa_nohp,
        l.nama as lapangan_nama,
        l.gambar as lapangan_gambar,
        j.nama as jenis_nama
      FROM booking b
      JOIN users u ON b.user_id = u.id
      JOIN lapangan l ON b.lapangan_id = l.id
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      WHERE b.id = ? OR b.kode_booking = ?
      LIMIT 1
    `;

    const [rows] = await pool.query(query, [id, id]);
    if (rows.length === 0) {
      return errorResponse(res, 'Booking tidak ditemukan', 404);
    }

    const booking = rows[0];

    // Admin tidak boleh melihat bukti booking
    if (req.user.role === 'admin') {
      return errorResponse(res, 'Admin tidak memiliki akses untuk melihat bukti booking.', 403);
    }

    // Jika penyewa biasa, pastikan hanya boleh melihat miliknya
    if (req.user.role === 'penyewa' && booking.user_id !== req.user.id) {
      return errorResponse(res, 'Anda tidak memiliki hak untuk melihat booking ini.', 403);
    }

    return successResponse(res, booking, 'Detail booking berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const pilihMetodePembayaran = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { metode_pembayaran, kode_voucher } = req.body;

    if (!metode_pembayaran) {
      return errorResponse(res, 'Metode pembayaran wajib dipilih', 400);
    }

    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM booking WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      await connection.rollback();
      return errorResponse(res, 'Booking tidak ditemukan', 404);
    }

    const booking = rows[0];
    if (req.user.role === 'penyewa' && booking.user_id !== req.user.id) {
      await connection.rollback();
      return errorResponse(res, 'Anda tidak memiliki hak untuk mengubah pembayaran booking ini.', 403);
    }

    const subtotal = booking.subtotal !== null && booking.subtotal !== undefined
      ? Number(booking.subtotal)
      : Number(booking.total_biaya);

    let voucherId = null;
    let appliedKode = null;
    let diskon = 0;
    let totalAkhir = subtotal;

    if (kode_voucher && kode_voucher.trim() !== '') {
      const [vRows] = await connection.query(
        'SELECT * FROM voucher WHERE UPPER(kode) = UPPER(?) FOR UPDATE',
        [kode_voucher.trim()]
      );
      if (vRows.length === 0) {
        await connection.rollback();
        return errorResponse(res, 'Kode voucher tidak ditemukan', 404);
      }

      const voucher = vRows[0];
      const calc = computeVoucherDiscount(voucher, subtotal);
      if (!calc.valid) {
        await connection.rollback();
        return errorResponse(res, calc.message, 400);
      }

      voucherId = voucher.id;
      appliedKode = voucher.kode;
      diskon = calc.diskon;
      totalAkhir = calc.total_akhir;

      if (booking.voucher_id !== voucher.id) {
        await connection.query('UPDATE voucher SET terpakai = terpakai + 1 WHERE id = ?', [voucher.id]);
      }
    }

    await connection.query(
      `UPDATE booking
       SET metode_pembayaran = ?, voucher_id = ?, kode_voucher = ?, subtotal = ?, diskon = ?, total_biaya = ?
       WHERE id = ?`,
      [metode_pembayaran, voucherId, appliedKode, subtotal, diskon, totalAkhir, id]
    );

    await connection.query(
      `INSERT INTO audit_log (user_id, aksi, booking_id, keterangan) VALUES (?, ?, ?, ?)`,
      [
        req.user.id,
        'PILIH_METODE_PEMBAYARAN',
        parseInt(id, 10),
        `Metode: ${metode_pembayaran}${appliedKode ? `, Voucher: ${appliedKode} (-Rp${diskon})` : ''}`
      ]
    );

    await connection.commit();

    return successResponse(res, {
      id: parseInt(id, 10),
      metode_pembayaran,
      kode_voucher: appliedKode,
      subtotal,
      diskon,
      total_biaya: totalAkhir
    }, 'Metode pembayaran berhasil disimpan');
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

export const konfirmasiPembayaran = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [booking] = await pool.query('SELECT * FROM booking WHERE id = ?', [id]);
    if (booking.length === 0) {
      return errorResponse(res, 'Booking tidak ditemukan', 404);
    }

    if (booking[0].status !== 'menunggu_pembayaran') {
      return errorResponse(res, `Booking berstatus '${booking[0].status}', tidak dapat dikonfirmasi lagi.`, 400);
    }

    await pool.query('UPDATE booking SET status = "dikonfirmasi" WHERE id = ?', [id]);

    await logAudit({
      userId: req.user.id,
      aksi: 'KONFIRMASI_PEMBAYARAN',
      bookingId: parseInt(id, 10),
      keterangan: `ACC pembayaran booking ${booking[0].kode_booking}`
    });

    return successResponse(res, null, 'Pembayaran booking berhasil dikonfirmasi!');
  } catch (error) {
    next(error);
  }
};

export const batalkanBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [booking] = await pool.query('SELECT * FROM booking WHERE id = ?', [id]);
    if (booking.length === 0) {
      return errorResponse(res, 'Booking tidak ditemukan', 404);
    }

    // Hak akses penyewa: hanya booking miliknya dan status harus 'menunggu_pembayaran'
    if (req.user.role === 'penyewa') {
      if (booking[0].user_id !== req.user.id) {
        return errorResponse(res, 'Anda tidak berhak membatalkan booking milik orang lain.', 403);
      }
      if (booking[0].status !== 'menunggu_pembayaran') {
        return errorResponse(res, 'Booking yang telah dikonfirmasi atau selesai tidak dapat dibatalkan sendiri. Hubungi petugas.', 400);
      }
    }

    if (['dibatalkan', 'selesai'].includes(booking[0].status)) {
      return errorResponse(res, `Booking sudah berstatus '${booking[0].status}'.`, 400);
    }

    await pool.query('UPDATE booking SET status = "dibatalkan" WHERE id = ?', [id]);

    await logAudit({
      userId: req.user.id,
      aksi: 'MEMBATALKAN_BOOKING',
      bookingId: parseInt(id, 10)
    });

    return successResponse(res, null, 'Booking berhasil dibatalkan');
  } catch (error) {
    next(error);
  }
};

export const selesaikanBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [booking] = await pool.query('SELECT * FROM booking WHERE id = ?', [id]);
    if (booking.length === 0) {
      return errorResponse(res, 'Booking tidak ditemukan', 404);
    }

    if (booking[0].status !== 'dikonfirmasi') {
      return errorResponse(res, 'Hanya booking yang telah dikonfirmasi yang dapat ditandai selesai.', 400);
    }

    await pool.query('UPDATE booking SET status = "selesai" WHERE id = ?', [id]);

    await logAudit({
      userId: req.user.id,
      aksi: 'MENANDAI_BOOKING_SELESAI',
      bookingId: parseInt(id, 10)
    });

    return successResponse(res, null, 'Booking berhasil ditandai selesai');
  } catch (error) {
    next(error);
  }
};
