import express from 'express';
import { getDashboardStats } from '../controllers/statsController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);
router.get('/dashboard', getDashboardStats);

export default router;
