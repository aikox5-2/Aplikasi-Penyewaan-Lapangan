import pool from '../config/database.js';
import { successResponse } from '../utils/response.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const role = req.user.role;
    const userId = req.user.id;

    if (role === 'admin') {
      const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
      const [lapanganCount] = await pool.query('SELECT COUNT(*) as count FROM lapangan');
      const [bookingCount] = await pool.query('SELECT COUNT(*) as count FROM booking');
      const [todayBookingCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE tanggal = CURDATE()');
      const [pendingCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE status = "menunggu_pembayaran"');
      const [revenue] = await pool.query('SELECT COALESCE(SUM(total_biaya), 0) as total FROM booking WHERE status IN ("dikonfirmasi", "selesai")');

      // Status distribusi
      const [statusRows] = await pool.query(
        'SELECT status, COUNT(*) as count FROM booking GROUP BY status'
      );

      // Pendapatan per lapangan
      const [lapanganRevenue] = await pool.query(
        `SELECT l.id, l.nama, COALESCE(SUM(b.total_biaya), 0) as pendapatan, COUNT(b.id) as total_booking
         FROM lapangan l
         LEFT JOIN booking b ON l.id = b.lapangan_id AND b.status IN ('dikonfirmasi', 'selesai')
         GROUP BY l.id
         ORDER BY pendapatan DESC`
      );

      // Recent bookings
      const [recentBookings] = await pool.query(
        `SELECT b.*, u.nama as nama_penyewa, u.nama as penyewa_nama, u.nama as user_nama,
                u.no_hp as no_hp, u.no_hp as penyewa_nohp,
                l.nama as nama_lapangan, l.nama as lapangan_nama,
                j.nama as nama_jenis, j.nama as jenis_nama
         FROM booking b
         JOIN users u ON b.user_id = u.id
         JOIN lapangan l ON b.lapangan_id = l.id
         JOIN jenis_lapangan j ON l.jenis_id = j.id
         ORDER BY b.id DESC
         LIMIT 6`
      );

      return successResponse(res, {
        total_users: userCount[0].count,
        total_pengguna: userCount[0].count,
        total_lapangan: lapanganCount[0].count,
        total_booking: bookingCount[0].count,
        booking_hari_ini: todayBookingCount[0].count,
        booking_menunggu_pembayaran: pendingCount[0].count,
        menunggu_konfirmasi: pendingCount[0].count,
        total_pendapatan: parseFloat(revenue[0].total),
        status_distribusi: statusRows,
        booking_per_status: statusRows,
        pendapatan_per_lapangan: lapanganRevenue,
        recent_bookings: recentBookings
      }, 'Statistik dashboard admin');
    }

    if (role === 'petugas') {
      const [todayCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE tanggal = CURDATE()');
      const [pendingCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE status = "menunggu_pembayaran"');
      const [confirmedCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE status = "dikonfirmasi"');
      const [doneCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE status = "selesai"');
      const [todayRevenue] = await pool.query(
        'SELECT COALESCE(SUM(total_biaya), 0) as total FROM booking WHERE tanggal = CURDATE() AND status IN ("dikonfirmasi", "selesai")'
      );

      // Booking terbaru
      const [recentBookings] = await pool.query(
        `SELECT b.*, u.nama as nama_penyewa, u.nama as penyewa_nama, u.nama as user_nama,
                u.no_hp as no_hp, u.no_hp as penyewa_nohp,
                l.nama as nama_lapangan, l.nama as lapangan_nama,
                j.nama as nama_jenis, j.nama as jenis_nama
         FROM booking b
         JOIN users u ON b.user_id = u.id
         JOIN lapangan l ON b.lapangan_id = l.id
         JOIN jenis_lapangan j ON l.jenis_id = j.id
         ORDER BY b.id DESC
         LIMIT 6`
      );

      return successResponse(res, {
        booking_hari_ini: todayCount[0].count,
        menunggu_konfirmasi: pendingCount[0].count,
        menunggu_pembayaran: pendingCount[0].count,
        dikonfirmasi: confirmedCount[0].count,
        dikonfirmasi_hari_ini: confirmedCount[0].count,
        selesai: doneCount[0].count,
        pendapatan_hari_ini: parseFloat(todayRevenue[0].total),
        booking_terbaru: recentBookings,
        recent_bookings: recentBookings
      }, 'Statistik dashboard petugas');
    }

    // Role: penyewa
    const [myBookingsCount] = await pool.query('SELECT COUNT(*) as count FROM booking WHERE user_id = ?', [userId]);
    const [myActiveCount] = await pool.query(
      'SELECT COUNT(*) as count FROM booking WHERE user_id = ? AND status IN ("menunggu_pembayaran", "dikonfirmasi")',
      [userId]
    );
    const [myDoneCount] = await pool.query(
      'SELECT COUNT(*) as count FROM booking WHERE user_id = ? AND status = "selesai"',
      [userId]
    );
    const [mySpending] = await pool.query(
      'SELECT COALESCE(SUM(total_biaya), 0) as total FROM booking WHERE user_id = ? AND status IN ("dikonfirmasi", "selesai")',
      [userId]
    );
    const [nextBooking] = await pool.query(
      `SELECT b.*, l.nama as lapangan_nama, l.nama as nama_lapangan, j.nama as jenis_nama, j.nama as nama_jenis
       FROM booking b
       JOIN lapangan l ON b.lapangan_id = l.id
       JOIN jenis_lapangan j ON l.jenis_id = j.id
       WHERE b.user_id = ? AND b.status IN ("menunggu_pembayaran", "dikonfirmasi") AND b.tanggal >= CURDATE()
       ORDER BY b.tanggal ASC, b.jam_mulai ASC
       LIMIT 1`,
      [userId]
    );

    return successResponse(res, {
      total_booking: myBookingsCount[0].count,
      total_booking_saya: myBookingsCount[0].count,
      booking_aktif: myActiveCount[0].count,
      booking_aktif_saya: myActiveCount[0].count,
      booking_selesai: myDoneCount[0].count,
      total_pengeluaran: parseFloat(mySpending[0].total),
      booking_berikutnya: nextBooking[0] || null
    }, 'Statistik dashboard penyewa');
  } catch (error) {
    next(error);
  }
};
