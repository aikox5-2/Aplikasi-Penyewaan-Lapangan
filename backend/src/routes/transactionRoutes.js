import express from 'express';
import {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  deleteAttachment
} from '../controllers/transactionController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { uploadReceipt } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getTransactions);
router.get('/:id', getTransactionById);
router.post('/', authorize(['admin', 'bendahara']), uploadReceipt.single('receipt_file'), createTransaction);
router.put('/:id', authorize(['admin', 'bendahara']), uploadReceipt.single('receipt_file'), updateTransaction);
router.delete('/:id', authorize(['admin', 'bendahara']), deleteTransaction);
router.delete('/attachments/:attachmentId', authorize(['admin', 'bendahara']), deleteAttachment);

export default router;
