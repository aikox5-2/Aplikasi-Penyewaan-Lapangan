import express from 'express';
import {
  getTarif,
  getTarifByLapangan,
  saveTarif,
  deleteTarif
} from '../controllers/tarifController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/lapangan/:lapanganId', getTarifByLapangan);
router.get('/', authenticate, authorize(['admin', 'petugas']), getTarif);
router.post('/', authenticate, authorize(['admin']), saveTarif);
router.put('/:id', authenticate, authorize(['admin']), saveTarif);
router.delete('/:id', authenticate, authorize(['admin']), deleteTarif);

export default router;
