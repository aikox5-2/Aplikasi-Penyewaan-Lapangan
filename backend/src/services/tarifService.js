import pool from '../config/database.js';

/**
 * Menghitung rincian biaya sewa lapangan berdasarkan:
 * - Tipe hari: Weekday (Senin-Jumat) / Weekend (Sabtu-Minggu)
 * - Penggunaan lampu: Siang (< jam_mulai_lampu) vs Malam (>= jam_mulai_lampu)
 * - Tarif yang tersimpan di tabel `tarif`
 */
export const hitungBiayaSewa = async (lapanganId, tanggalStr, jamMulaiStr, jamSelesaiStr) => {
  // 1. Ambil info lapangan
  const [lapanganRows] = await pool.query(
    'SELECT id, nama, jam_buka, jam_tutup, jam_mulai_lampu, status FROM lapangan WHERE id = ?',
    [lapanganId]
  );

  if (lapanganRows.length === 0) {
    throw new Error('Lapangan tidak ditemukan');
  }

  const lapangan = lapanganRows[0];

  if (lapangan.status !== 'aktif') {
    throw new Error('Lapangan sedang nonaktif dan tidak dapat dibooking.');
  }

  // Parse waktu
  const parseHour = (timeStr) => {
    const parts = timeStr.split(':');
    return parseInt(parts[0], 10);
  };

  const jamMulai = parseHour(jamMulaiStr);
  const jamSelesai = parseHour(jamSelesaiStr);
  const jamBuka = parseHour(lapangan.jam_buka);
  const jamTutup = parseHour(lapangan.jam_tutup);
  const jamMulaiLampu = parseHour(lapangan.jam_mulai_lampu || '17:00:00');

  if (jamMulai >= jamSelesai) {
    throw new Error('Jam selesai harus lebih besar dari jam mulai.');
  }

  if (jamMulai < jamBuka || jamSelesai > jamTutup) {
    throw new Error(`Jam booking harus berada dalam jam operasional (${lapangan.jam_buka.slice(0,5)} - ${lapangan.jam_tutup.slice(0,5)}).`);
  }

  const durasiJam = jamSelesai - jamMulai;

  // 2. Tentukan weekday / weekend
  const tgl = new Date(tanggalStr);
  const dayOfWeek = tgl.getDay(); // 0 = Minggu, 6 = Sabtu
  const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
  const tipeHari = isWeekend ? 'weekend' : 'weekday';

  // 3. Ambil tarif lapangan dari database
  const [tarifRows] = await pool.query(
    'SELECT * FROM tarif WHERE lapangan_id = ? AND tipe_hari = ?',
    [lapanganId, tipeHari]
  );

  if (tarifRows.length === 0) {
    throw new Error(`Tarif lapangan belum diatur oleh admin untuk hari ${tipeHari}.`);
  }

  const tarifSiang = tarifRows.find(t => t.pakai_lampu === 0);
  const tarifMalam = tarifRows.find(t => t.pakai_lampu === 1);

  // 4. Hitung alokasi jam siang vs jam malam
  let jamSiang = 0;
  let jamMalam = 0;

  for (let h = jamMulai; h < jamSelesai; h++) {
    if (h < jamMulaiLampu) {
      jamSiang++;
    } else {
      jamMalam++;
    }
  }

  // Validasi ketersediaan tarif untuk segmen waktu yang dipesan
  if (jamSiang > 0 && !tarifSiang) {
    throw new Error(`Tarif siang (${tipeHari}) belum diatur oleh admin.`);
  }

  if (jamMalam > 0 && !tarifMalam) {
    throw new Error(`Tarif malam / lampu (${tipeHari}) belum diatur oleh admin.`);
  }

  const hargaSiangPerJam = tarifSiang ? parseFloat(tarifSiang.harga_per_jam) : 0;
  const hargaMalamPerJam = tarifMalam ? parseFloat(tarifMalam.harga_per_jam) : 0;

  const totalSiang = jamSiang * hargaSiangPerJam;
  const totalMalam = jamMalam * hargaMalamPerJam;
  const totalBiaya = totalSiang + totalMalam;

  return {
    durasiJam,
    totalBiaya,
    tipeHari,
    breakdown: {
      jamSiang,
      hargaSiangPerJam,
      totalSiang,
      jamMalam,
      hargaMalamPerJam,
      totalMalam,
      jamMulaiLampu
    }
  };
};
