import pool from '../config/database.js';
import { hitungBiayaSewa } from './tarifService.js';
import { logAudit } from '../utils/auditLogger.js';

export const createBookingService = async ({ userId, lapanganId, tanggal, jamMulai, jamSelesai, creatorId, catatan = null }) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Lock lapangan row agar concurrency aman
    const [lapanganRows] = await connection.query(
      'SELECT id, nama, status FROM lapangan WHERE id = ? FOR UPDATE',
      [lapanganId]
    );

    if (lapanganRows.length === 0) {
      throw new Error('Lapangan tidak ditemukan');
    }

    if (lapanganRows[0].status !== 'aktif') {
      throw new Error('Lapangan sedang nonaktif.');
    }

    // 2. Hitung biaya & durasi di backend
    const { durasiJam, totalBiaya } = await hitungBiayaSewa(lapanganId, tanggal, jamMulai, jamSelesai);

    // 3. Cek bentrok jadwal (Overlap check)
    // Overlap condition:
    // booking_lama.jam_mulai < booking_baru.jam_selesai AND booking_lama.jam_selesai > booking_baru.jam_mulai
    const [bentrokRows] = await connection.query(
      `SELECT id, jam_mulai, jam_selesai, status FROM booking 
       WHERE lapangan_id = ? 
         AND tanggal = ? 
         AND status IN ('menunggu_pembayaran', 'dikonfirmasi')
         AND jam_mulai < ? 
         AND jam_selesai > ?
       FOR UPDATE`,
      [lapanganId, tanggal, jamSelesai, jamMulai]
    );

    if (bentrokRows.length > 0) {
      throw new Error('Maaf, jadwal lapangan sudah dibooking. Silakan pilih jam lain.');
    }

    // 4. Generate kode booking unik
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const dateCode = tanggal.replace(/-/g, '');
    const kodeBooking = `BK-${dateCode}-${randomSuffix}`;

    // 5. Insert data booking
    const [result] = await connection.query(
      `INSERT INTO booking 
       (kode_booking, user_id, lapangan_id, tanggal, jam_mulai, jam_selesai, durasi_jam, subtotal, total_biaya, status, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu_pembayaran', ?)`,
      [kodeBooking, userId, lapanganId, tanggal, jamMulai, jamSelesai, durasiJam, totalBiaya, totalBiaya, catatan]
    );

    const bookingId = result.insertId;

    // 6. Catat ke audit_log
    await connection.query(
      `INSERT INTO audit_log (user_id, aksi, booking_id, keterangan) VALUES (?, ?, ?, ?)`,
      [
        creatorId || userId,
        'MEMBUAT_BOOKING',
        bookingId,
        `Booking ${kodeBooking} (${lapanganRows[0].nama})${catatan ? ` · Penyewa: ${catatan}` : ''}`
      ]
    );

    await connection.commit();

    return {
      id: bookingId,
      kode_booking: kodeBooking,
      user_id: userId,
      lapangan_id: lapanganId,
      tanggal,
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai,
      durasi_jam: durasiJam,
      total_biaya: totalBiaya,
      status: 'menunggu_pembayaran'
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
