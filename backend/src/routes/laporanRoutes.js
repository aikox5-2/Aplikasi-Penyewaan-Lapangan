import express from 'express';
import { getPendapatan, getPendapatanPerLapangan, exportLaporan } from '../controllers/laporanController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize(['admin']));

router.get('/pendapatan', getPendapatan);
router.get('/pendapatan-per-lapangan', getPendapatanPerLapangan);
router.get('/export', exportLaporan);

export default router;
