import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const runSeed = async () => {
  console.log('--- Seeding Database LapanganKita ---');
  const sqlPath = path.resolve(__dirname, '../../../database/seed.sql');

  if (!fs.existsSync(sqlPath)) {
    console.error(`File seed.sql tidak ditemukan di: ${sqlPath}`);
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lapangankita',
    multipleStatements: true
  });

  try {
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    await connection.query(sqlContent);

    // Hash valid passwords
    const salt = await bcrypt.genSalt(10);
    const adminHash = await bcrypt.hash('admin123', salt);
    const petugasHash = await bcrypt.hash('petugas123', salt);
    const penyewaHash = await bcrypt.hash('penyewa123', salt);

    await connection.query('UPDATE users SET password = ? WHERE username = ?', [adminHash, 'admin']);
    await connection.query('UPDATE users SET password = ? WHERE username = ?', [petugasHash, 'petugas']);
    await connection.query('UPDATE users SET password = ? WHERE username = ?', [penyewaHash, 'penyewa1']);
    await connection.query('UPDATE users SET password = ? WHERE username = ?', [penyewaHash, 'penyewa2']);

    // Verifikasi kepatuhan aturan soal
    const [userRows] = await connection.query('SELECT COUNT(*) as count FROM users');
    const [jenisRows] = await connection.query('SELECT COUNT(*) as count FROM jenis_lapangan');
    const [lapanganRows] = await connection.query('SELECT COUNT(*) as count FROM lapangan');
    const [tarifRows] = await connection.query('SELECT COUNT(*) as count FROM tarif');
    const [bookingRows] = await connection.query('SELECT COUNT(*) as count FROM booking');
    const [auditRows] = await connection.query('SELECT COUNT(*) as count FROM audit_log');

    console.log('✓ Seeding database LapanganKita berhasil!');
    console.log('--- Status Verifikasi Data Awal ---');
    console.log(`- Users: ${userRows[0].count} akun (2 penyewa, 1 petugas, 1 admin)`);
    console.log(`- Jenis Lapangan: ${jenisRows[0].count} kategori`);
    console.log(`- Lapangan: ${lapanganRows[0].count} unit`);
    console.log(`- Tarif: ${tarifRows[0].count} (WAJIB KOSONG: ${tarifRows[0].count === 0 ? 'MEMENUHI SYARAT' : 'SALAH'})`);
    console.log(`- Booking: ${bookingRows[0].count} (WAJIB KOSONG: ${bookingRows[0].count === 0 ? 'MEMENUHI SYARAT' : 'SALAH'})`);
    console.log(`- Audit Log: ${auditRows[0].count} (WAJIB KOSONG: ${auditRows[0].count === 0 ? 'MEMENUHI SYARAT' : 'SALAH'})`);
  } catch (err) {
    console.error('Seeding gagal:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
};

runSeed();
