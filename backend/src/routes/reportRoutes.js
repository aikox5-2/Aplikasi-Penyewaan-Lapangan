import express from 'express';
import { getReportSummary, getReportTransactions, getReportExport } from '../controllers/reportController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getReportSummary);
router.get('/transactions', getReportTransactions);
router.get('/export', getReportExport);

export default router;
