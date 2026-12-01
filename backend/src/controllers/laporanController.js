import pool from '../config/database.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';

export const getPendapatan = async (req, res, next) => {
  try {
    const { start_date, end_date, lapangan_id } = req.query;

    const conditions = ["b.status IN ('dikonfirmasi', 'selesai')"];
    const params = [];

    if (start_date) {
      conditions.push('b.tanggal >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('b.tanggal <= ?');
      params.push(end_date);
    }

    if (lapangan_id) {
      conditions.push('b.lapangan_id = ?');
      params.push(lapangan_id);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // Total pendapatan & total booking sah
    const [summaryRows] = await pool.query(
      `SELECT 
        COALESCE(SUM(b.total_biaya), 0) as total_pendapatan,
        COUNT(b.id) as total_booking_lunas,
        COALESCE(SUM(b.durasi_jam), 0) as total_jam_tersewa,
        COALESCE(AVG(b.total_biaya), 0) as rata_rata_per_booking
       FROM booking b
       ${whereClause}`,
      params
    );

    // Tren pendapatan harian
    const [trendRows] = await pool.query(
      `SELECT 
        DATE_FORMAT(b.tanggal, '%Y-%m-%d') as tanggal,
        COUNT(b.id) as count,
        COALESCE(SUM(b.total_biaya), 0) as pendapatan
       FROM booking b
       ${whereClause}
       GROUP BY DATE_FORMAT(b.tanggal, '%Y-%m-%d')
       ORDER BY tanggal ASC`,
      params
    );

    // Ringkasan status keseluruhan (termasuk menunggu pembayaran dan dibatalkan untuk dashboard admin)
    const [statusCountRows] = await pool.query(
      `SELECT 
        status, 
        COUNT(id) as count, 
        COALESCE(SUM(total_biaya), 0) as total
       FROM booking
       GROUP BY status`
    );

    // Daftar transaksi lunas pada periode ini
    const [bookingRows] = await pool.query(
      `SELECT b.*, u.nama as penyewa_nama, u.nama as nama_penyewa, u.no_hp as no_hp,
              l.nama as lapangan_nama, l.nama as nama_lapangan, j.nama as jenis_nama
       FROM booking b
       JOIN users u ON b.user_id = u.id
       JOIN lapangan l ON b.lapangan_id = l.id
       JOIN jenis_lapangan j ON l.jenis_id = j.id
       ${whereClause}
       ORDER BY b.tanggal DESC, b.jam_mulai DESC`,
      params
    );

    return successResponse(res, {
      summary: {
        total_pendapatan: summaryRows[0]?.total_pendapatan || 0,
        total_transaksi: summaryRows[0]?.total_booking_lunas || 0,
        total_jam: summaryRows[0]?.total_jam_tersewa || 0,
        ...summaryRows[0]
      },
      bookings: bookingRows,
      tren: trendRows,
      status_distribusi: statusCountRows
    }, 'Laporan pendapatan berhasil dimuat');
  } catch (error) {
    next(error);
  }
};

export const getPendapatanPerLapangan = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    const conditions = ["b.status IN ('dikonfirmasi', 'selesai')"];
    const params = [];

    if (start_date) {
      conditions.push('b.tanggal >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('b.tanggal <= ?');
      params.push(end_date);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const query = `
      SELECT 
        l.id as lapangan_id,
        l.nama as lapangan_nama,
        j.nama as jenis_nama,
        COUNT(b.id) as total_booking,
        COALESCE(SUM(b.durasi_jam), 0) as total_durasi,
        COALESCE(SUM(b.total_biaya), 0) as total_pendapatan
      FROM lapangan l
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      LEFT JOIN booking b ON l.id = b.lapangan_id AND (${conditions.join(' AND ')})
      GROUP BY l.id
      ORDER BY total_pendapatan DESC
    `;

    const [rows] = await pool.query(query, params);

    return successResponse(res, rows, 'Rekap pendapatan per lapangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const exportLaporan = async (req, res, next) => {
  try {
    const { start_date, end_date, lapangan_id } = req.query;

    const conditions = [];
    const params = [];

    if (start_date) {
      conditions.push('b.tanggal >= ?');
      params.push(start_date);
    }
    if (end_date) {
      conditions.push('b.tanggal <= ?');
      params.push(end_date);
    }
    if (lapangan_id) {
      conditions.push('b.lapangan_id = ?');
      params.push(lapangan_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        b.kode_booking,
        b.tanggal,
        b.jam_mulai,
        b.jam_selesai,
        b.durasi_jam,
        b.total_biaya,
        b.status,
        l.nama as lapangan_nama,
        j.nama as jenis_nama,
        u.nama as penyewa_nama,
        u.no_hp as penyewa_nohp
      FROM booking b
      JOIN lapangan l ON b.lapangan_id = l.id
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      JOIN users u ON b.user_id = u.id
      ${whereClause}
      ORDER BY b.tanggal ASC, b.jam_mulai ASC
    `;

    const [rows] = await pool.query(query, params);

    await logAudit({
      userId: req.user.id,
      aksi: 'EKSPOR_LAPORAN_EXCEL_CSV'
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-booking-lapangankita.csv"');

    // UTF-8 BOM
    let csv = '\uFEFF';
    csv += 'No,Kode Booking,Tanggal,Jam Mulai,Jam Selesai,Durasi (Jam),Lapangan,Jenis,Nama Penyewa,No HP,Total Biaya (Rp),Status Pembayaran\r\n';

    rows.forEach((row, idx) => {
      csv += [
        idx + 1,
        `"${row.kode_booking}"`,
        `"${row.tanggal}"`,
        `"${row.jam_mulai.slice(0,5)}"`,
        `"${row.jam_selesai.slice(0,5)}"`,
        row.durasi_jam,
        `"${row.lapangan_nama.replace(/"/g, '""')}"`,
        `"${row.jenis_nama.replace(/"/g, '""')}"`,
        `"${row.penyewa_nama.replace(/"/g, '""')}"`,
        `"${row.penyewa_nohp || '-'}"`,
        row.total_biaya,
        `"${row.status.toUpperCase()}"`
      ].join(',') + '\r\n';
    });

    return res.send(csv);
  } catch (error) {
    next(error);
  }
};
