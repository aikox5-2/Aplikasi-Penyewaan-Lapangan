import express from 'express';
import {
  createBooking,
  getJadwalLapangan,
  getBookings,
  getRiwayatSaya,
  getBookingById,
  pilihMetodePembayaran,
  konfirmasiPembayaran,
  batalkanBooking,
  selesaikanBooking
} from '../controllers/bookingController.js';
import { authenticate, optionalAuthenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Jadwal lapangan dapat dilihat publik/penyewa/petugas (admin dilarang)
router.get('/jadwal/:lapanganId', optionalAuthenticate, getJadwalLapangan);

// Semua route di bawah wajib login
router.use(authenticate);

router.get('/riwayat/saya', authorize(['penyewa', 'petugas']), getRiwayatSaya);
router.get('/', authorize(['petugas']), getBookings);
router.get('/:id', authorize(['penyewa', 'petugas']), getBookingById);
router.post('/', authorize(['penyewa', 'petugas']), createBooking);
router.patch('/:id/pembayaran', authorize(['penyewa', 'petugas']), pilihMetodePembayaran);
router.patch('/:id/konfirmasi', authorize(['petugas']), konfirmasiPembayaran);
router.patch('/:id/batal', authorize(['penyewa', 'petugas']), batalkanBooking);
router.patch('/:id/selesai', authorize(['petugas']), selesaikanBooking);

export default router;
