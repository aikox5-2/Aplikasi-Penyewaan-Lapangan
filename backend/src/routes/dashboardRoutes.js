import express from 'express';
import { getDashboardSummary, getDashboardCharts, getRecentTransactions } from '../controllers/dashboardController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getDashboardSummary);
router.get('/charts', getDashboardCharts);
router.get('/recent-transactions', getRecentTransactions);

export default router;
