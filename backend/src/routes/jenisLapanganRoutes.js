import express from 'express';
import {
  getJenisLapangan,
  createJenisLapangan,
  updateJenisLapangan,
  deleteJenisLapangan
} from '../controllers/jenisLapanganController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', getJenisLapangan);
router.post('/', authenticate, authorize(['admin']), createJenisLapangan);
router.put('/:id', authenticate, authorize(['admin']), updateJenisLapangan);
router.delete('/:id', authenticate, authorize(['admin']), deleteJenisLapangan);

export default router;
