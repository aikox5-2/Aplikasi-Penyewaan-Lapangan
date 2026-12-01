import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const runMigration = async () => {
  console.log('--- Migrasi Database LapanganKita ---');
  const sqlPath = path.resolve(__dirname, '../../../database/skema.sql');

  if (!fs.existsSync(sqlPath)) {
    console.error(`File skema.sql tidak ditemukan di: ${sqlPath}`);
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(sqlPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log(`Menghubungkan ke MySQL ${process.env.DB_HOST}:${process.env.DB_PORT}...`);
    await connection.query(sqlContent);
    console.log('✓ Skema database lapangankita berhasil dibuat (6 tabel sesuai ERD)!');
  } catch (err) {
    console.error('Migrasi gagal:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
};

runMigration();
