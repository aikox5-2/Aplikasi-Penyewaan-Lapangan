import express from 'express';
import {
  getLapangan,
  getLapanganById,
  createLapangan,
  updateLapangan,
  deleteLapangan
} from '../controllers/lapanganController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { uploadLapanganImage } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

router.get('/', getLapangan);
router.get('/:id', getLapanganById);
router.post('/', authenticate, authorize(['admin']), uploadLapanganImage.array('gambar', 10), createLapangan);
router.put('/:id', authenticate, authorize(['admin']), uploadLapanganImage.array('gambar', 10), updateLapangan);
router.delete('/:id', authenticate, authorize(['admin']), deleteLapangan);

export default router;
