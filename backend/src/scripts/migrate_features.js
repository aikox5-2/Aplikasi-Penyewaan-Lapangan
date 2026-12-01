import pool from '../config/database.js';

const migrate = async () => {
  const queries = [
    `ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS keterangan VARCHAR(255) NULL`,
    `ALTER TABLE lapangan ADD COLUMN IF NOT EXISTS fasilitas TEXT NULL`,
    `ALTER TABLE lapangan ADD COLUMN IF NOT EXISTS gambar_list TEXT NULL`,
    `CREATE TABLE IF NOT EXISTS voucher (
      id INT AUTO_INCREMENT PRIMARY KEY,
      kode VARCHAR(50) NOT NULL UNIQUE,
      nama VARCHAR(100) NOT NULL,
      tipe_diskon ENUM('persen', 'nominal') NOT NULL DEFAULT 'nominal',
      nilai_diskon DECIMAL(10,0) NOT NULL,
      min_transaksi DECIMAL(10,0) NOT NULL DEFAULT 0,
      maks_diskon DECIMAL(10,0) NULL,
      kuota INT NULL,
      terpakai INT NOT NULL DEFAULT 0,
      berlaku_sampai DATE NULL,
      status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `ALTER TABLE booking ADD COLUMN IF NOT EXISTS metode_pembayaran VARCHAR(100) NULL`,
    `ALTER TABLE booking ADD COLUMN IF NOT EXISTS voucher_id INT NULL`,
    `ALTER TABLE booking ADD COLUMN IF NOT EXISTS kode_voucher VARCHAR(50) NULL`,
    `ALTER TABLE booking ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,0) NULL`,
    `ALTER TABLE booking ADD COLUMN IF NOT EXISTS diskon DECIMAL(10,0) NOT NULL DEFAULT 0`
  ];

  for (const q of queries) {
    try {
      await pool.query(q);
      console.log('OK:', q.replace(/\s+/g, ' ').slice(0, 70));
    } catch (err) {
      console.error('ERR:', err.message);
    }
  }
  process.exit(0);
};

migrate();
