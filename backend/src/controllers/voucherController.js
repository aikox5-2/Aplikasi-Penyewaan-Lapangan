import pool from '../config/database.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';

export const computeVoucherDiscount = (voucher, subtotal) => {
  const total = Number(subtotal) || 0;
  const minTrx = Number(voucher.min_transaksi) || 0;

  if (voucher.status !== 'aktif') {
    return { valid: false, message: 'Voucher tidak aktif.' };
  }
  if (voucher.berlaku_sampai) {
    const todayStr = new Date().toISOString().split('T')[0];
    const expStr = new Date(voucher.berlaku_sampai).toISOString().split('T')[0];
    if (expStr < todayStr) {
      return { valid: false, message: 'Masa berlaku voucher sudah habis.' };
    }
  }
  if (voucher.kuota !== null && voucher.kuota !== undefined && Number(voucher.terpakai) >= Number(voucher.kuota)) {
    return { valid: false, message: 'Kuota voucher sudah habis.' };
  }
  if (total < minTrx) {
    return { valid: false, message: `Minimal transaksi untuk voucher ini adalah Rp${minTrx.toLocaleString('id-ID')}.` };
  }

  let diskon = 0;
  if (voucher.tipe_diskon === 'persen') {
    diskon = Math.round((total * Number(voucher.nilai_diskon)) / 100);
    if (voucher.maks_diskon && Number(voucher.maks_diskon) > 0) {
      diskon = Math.min(diskon, Number(voucher.maks_diskon));
    }
  } else {
    diskon = Number(voucher.nilai_diskon);
  }
  diskon = Math.min(diskon, total);

  return {
    valid: true,
    diskon,
    total_akhir: Math.max(0, total - diskon)
  };
};

export const getVouchers = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM voucher ORDER BY id DESC');
    return successResponse(res, rows, 'Daftar voucher berhasil dimuat');
  } catch (error) {
    next(error);
  }
};

export const cekVoucher = async (req, res, next) => {
  try {
    const { kode, subtotal } = req.body;
    if (!kode) {
      return errorResponse(res, 'Kode voucher wajib diisi', 400);
    }

    const [rows] = await pool.query('SELECT * FROM voucher WHERE UPPER(kode) = UPPER(?) LIMIT 1', [kode.trim()]);
    if (rows.length === 0) {
      return errorResponse(res, 'Kode voucher tidak ditemukan', 404);
    }

    const voucher = rows[0];
    const calc = computeVoucherDiscount(voucher, subtotal);
    if (!calc.valid) {
      return errorResponse(res, calc.message, 400);
    }

    return successResponse(res, {
      voucher,
      diskon: calc.diskon,
      total_akhir: calc.total_akhir
    }, 'Voucher valid dan berhasil diterapkan!');
  } catch (error) {
    next(error);
  }
};

export const createVoucher = async (req, res, next) => {
  try {
    const {
      kode,
      nama,
      tipe_diskon = 'nominal',
      nilai_diskon,
      min_transaksi = 0,
      maks_diskon = null,
      kuota = null,
      berlaku_sampai = null,
      status = 'aktif'
    } = req.body;

    if (!kode || !nama || nilai_diskon === undefined) {
      return errorResponse(res, 'Kode, nama, dan nilai diskon wajib diisi', 400);
    }

    const cleanKode = kode.trim().toUpperCase();
    const [dup] = await pool.query('SELECT id FROM voucher WHERE kode = ?', [cleanKode]);
    if (dup.length > 0) {
      return errorResponse(res, 'Kode voucher sudah digunakan', 409);
    }

    const [result] = await pool.query(
      `INSERT INTO voucher (kode, nama, tipe_diskon, nilai_diskon, min_transaksi, maks_diskon, kuota, berlaku_sampai, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanKode,
        nama.trim(),
        tipe_diskon,
        Number(nilai_diskon),
        Number(min_transaksi) || 0,
        maks_diskon ? Number(maks_diskon) : null,
        kuota ? Number(kuota) : null,
        berlaku_sampai || null,
        status
      ]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'TAMBAH_VOUCHER',
      keterangan: `Menambahkan voucher ${cleanKode} (${nama})`
    });

    return successResponse(res, { id: result.insertId, kode: cleanKode, nama }, 'Voucher berhasil ditambahkan', 201);
  } catch (error) {
    next(error);
  }
};

export const updateVoucher = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      kode,
      nama,
      tipe_diskon = 'nominal',
      nilai_diskon,
      min_transaksi = 0,
      maks_diskon = null,
      kuota = null,
      berlaku_sampai = null,
      status = 'aktif'
    } = req.body;

    const [existing] = await pool.query('SELECT * FROM voucher WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Voucher tidak ditemukan', 404);
    }

    const cleanKode = (kode || existing[0].kode).trim().toUpperCase();
    if (cleanKode !== existing[0].kode) {
      const [dup] = await pool.query('SELECT id FROM voucher WHERE kode = ? AND id != ?', [cleanKode, id]);
      if (dup.length > 0) {
        return errorResponse(res, 'Kode voucher sudah digunakan', 409);
      }
    }

    await pool.query(
      `UPDATE voucher
       SET kode = ?, nama = ?, tipe_diskon = ?, nilai_diskon = ?, min_transaksi = ?, maks_diskon = ?, kuota = ?, berlaku_sampai = ?, status = ?
       WHERE id = ?`,
      [
        cleanKode,
        (nama || existing[0].nama).trim(),
        tipe_diskon,
        Number(nilai_diskon),
        Number(min_transaksi) || 0,
        maks_diskon ? Number(maks_diskon) : null,
        kuota ? Number(kuota) : null,
        berlaku_sampai || null,
        status,
        id
      ]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'EDIT_VOUCHER',
      keterangan: `Memperbarui voucher ${cleanKode}`
    });

    return successResponse(res, { id: parseInt(id, 10), kode: cleanKode }, 'Voucher berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const deleteVoucher = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT kode FROM voucher WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Voucher tidak ditemukan', 404);
    }

    await pool.query('DELETE FROM voucher WHERE id = ?', [id]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'HAPUS_VOUCHER',
      keterangan: `Menghapus voucher ${existing[0].kode}`
    });

    return successResponse(res, null, 'Voucher berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
