import express from 'express';
import { getAnalysisSummary, getAnalysisExpenses, getAnalysisTrends } from '../controllers/analysisController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getAnalysisSummary);
router.get('/expenses', getAnalysisExpenses);
router.get('/trends', getAnalysisTrends);

export default router;
