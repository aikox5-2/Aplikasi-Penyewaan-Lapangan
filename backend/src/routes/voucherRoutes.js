import express from 'express';
import {
  getVouchers,
  cekVoucher,
  createVoucher,
  updateVoucher,
  deleteVoucher
} from '../controllers/voucherController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/', authorize(['admin', 'petugas']), getVouchers);
router.post('/cek', cekVoucher);
router.post('/', authorize(['admin']), createVoucher);
router.put('/:id', authorize(['admin']), updateVoucher);
router.delete('/:id', authorize(['admin']), deleteVoucher);

export default router;
